#!/usr/bin/env python3
"""
CompCompass Data Pipeline v0.0.1

Fetches BLS OEWS salary data and BEA Regional Price Parities,
joins them by state, and computes purchasing-power metrics.

Usage:
    make data
    # or: .venv/bin/python src/pipeline/fetch_and_process.py
"""

import csv
import io
import json
import os
import sys
import zipfile
from pathlib import Path

import requests

PROJECT_ROOT = Path(__file__).parent.parent.parent
RAW_DIR = PROJECT_ROOT / "data" / "raw"
PROCESSED_DIR = PROJECT_ROOT / "data" / "processed"
OCCUPATIONS_FILE = PROJECT_ROOT / "config" / "occupations.json"

RAW_DIR.mkdir(exist_ok=True)
PROCESSED_DIR.mkdir(exist_ok=True)

SESSION = requests.Session()
SESSION.headers.update({
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
})

BLS_OEWS_URLS = [
    ("2024", "https://www.bls.gov/oes/special-requests/oesm24st.zip"),
    ("2023", "https://www.bls.gov/oes/special-requests/oesm23st.zip"),
]

BEA_RPP_URL = "https://apps.bea.gov/regional/zip/SARPP.zip"

STATE_FIPS = {
    "01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA",
    "08": "CO", "09": "CT", "10": "DE", "11": "DC", "12": "FL",
    "13": "GA", "15": "HI", "16": "ID", "17": "IL", "18": "IN",
    "19": "IA", "20": "KS", "21": "KY", "22": "LA", "23": "ME",
    "24": "MD", "25": "MA", "26": "MI", "27": "MN", "28": "MS",
    "29": "MO", "30": "MT", "31": "NE", "32": "NV", "33": "NH",
    "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND",
    "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI",
    "45": "SC", "46": "SD", "47": "TN", "48": "TX", "49": "UT",
    "50": "VT", "51": "VA", "53": "WA", "54": "WV", "55": "WI",
    "56": "WY",
}

STATE_NAMES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas",
    "CA": "California", "CO": "Colorado", "CT": "Connecticut",
    "DE": "Delaware", "DC": "District of Columbia", "FL": "Florida",
    "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois",
    "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky",
    "LA": "Louisiana", "ME": "Maine", "MD": "Maryland",
    "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota",
    "MS": "Mississippi", "MO": "Missouri", "MT": "Montana",
    "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire",
    "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York",
    "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio",
    "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania",
    "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota",
    "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont",
    "VA": "Virginia", "WA": "Washington", "WV": "West Virginia",
    "WI": "Wisconsin", "WY": "Wyoming",
}

FIPS_BY_ABBR = {v: k for k, v in STATE_FIPS.items()}


def fetch_bls_oews() -> tuple[str, Path]:
    """Download BLS OEWS state-level zip, extract data file."""
    for year, url in BLS_OEWS_URLS:
        zip_path = RAW_DIR / f"oesm{year[2:]}st.zip"
        if zip_path.exists():
            print(f"  Using cached BLS OEWS {year}: {zip_path}")
            return year, _extract_oews_file(zip_path)
        print(f"  Downloading BLS OEWS {year} from {url} ...")
        try:
            resp = SESSION.get(url, timeout=120)
            resp.raise_for_status()
            zip_path.write_bytes(resp.content)
            print(f"  Saved {len(resp.content):,} bytes")
            return year, _extract_oews_file(zip_path)
        except requests.HTTPError as e:
            print(f"  Failed for {year}: {e}")
            continue
    raise RuntimeError(
        "Could not download BLS OEWS data. "
        "Download manually from https://www.bls.gov/oes/tables.htm "
        f"and place the zip in {RAW_DIR}/"
    )


def _extract_oews_file(zip_path: Path) -> Path:
    """Extract the state-level data file from the OEWS zip."""
    with zipfile.ZipFile(zip_path, "r") as zf:
        names = zf.namelist()
        target = None
        for name in names:
            lower = name.lower()
            if "state" in lower and lower.endswith((".xlsx", ".csv")):
                target = name
                break
        if target is None:
            for name in names:
                if name.lower().endswith((".xlsx", ".csv")):
                    target = name
                    break
        if target is None:
            raise RuntimeError(f"No data file in {zip_path}. Contents: {names}")
        extracted = RAW_DIR / target
        if not extracted.exists():
            zf.extract(target, RAW_DIR)
        print(f"  Extracted: {extracted}")
        return extracted


def fetch_bea_rpp() -> tuple[str, dict[str, float]]:
    """Download BEA RPP bulk CSV, parse latest year. Returns (year, {fips: rpp})."""
    zip_path = RAW_DIR / "SARPP.zip"
    if not zip_path.exists():
        print(f"  Downloading BEA RPP from {BEA_RPP_URL} ...")
        resp = SESSION.get(BEA_RPP_URL, timeout=60)
        resp.raise_for_status()
        zip_path.write_bytes(resp.content)
        print(f"  Saved {len(resp.content):,} bytes")
    else:
        print(f"  Using cached BEA RPP: {zip_path}")

    with zipfile.ZipFile(zip_path, "r") as zf:
        csv_name = None
        for name in zf.namelist():
            if name.startswith("SARPP_STATE") and name.endswith(".csv"):
                csv_name = name
                break
        if csv_name is None:
            raise RuntimeError(f"No SARPP_STATE CSV in {zip_path}: {zf.namelist()}")

        with zf.open(csv_name) as f:
            text = f.read().decode("utf-8-sig")

    reader = csv.DictReader(io.StringIO(text))
    rows = list(reader)

    year_cols = sorted(
        col for col in rows[0].keys() if col.isdigit() and len(col) == 4
    )

    rpp_data: dict[str, float] = {}
    latest_year = None

    for yr in reversed(year_cols):
        rpp_for_year: dict[str, float] = {}
        for row in rows:
            line_code = (row.get("LineCode") or "").strip()
            if line_code != "1":
                continue
            fips_raw = (row.get("GeoFIPS") or "").strip().strip('"').strip()
            if not fips_raw:
                continue
            fips = fips_raw.zfill(5)[:2]
            if fips not in STATE_FIPS:
                continue
            val = (row.get(yr) or "").strip()
            if val and val not in ("(NA)", "(D)", ""):
                try:
                    rpp_for_year[fips] = float(val.replace(",", ""))
                except ValueError:
                    pass
        if len(rpp_for_year) >= 45:
            rpp_data = rpp_for_year
            latest_year = yr
            break

    if not rpp_data:
        raise RuntimeError("Could not parse any RPP data from BEA CSV")

    print(f"  BEA RPP year: {latest_year}, {len(rpp_data)} states/territories")
    return latest_year, rpp_data


def parse_numeric(value: str) -> float | None:
    """Parse a BLS numeric field. Returns None for suppressed/missing values."""
    if not value:
        return None
    v = value.strip().replace(",", "")
    suppressed = {"*", "**", "#", "N/A", "na", ""}
    if v in suppressed or v.startswith("("):
        return None
    try:
        return float(v)
    except ValueError:
        return None


def load_bls_data(data_path: Path, soc_code: str) -> dict[str, dict]:
    """Load BLS OEWS data for a given SOC code."""
    if data_path.suffix.lower() == ".xlsx":
        return _load_bls_xlsx(data_path, soc_code)
    return _load_bls_csv(data_path, soc_code)


def _is_state_record(row: dict) -> tuple[bool, str]:
    """Check if a BLS row is a state-level record. Returns (is_state, fips)."""
    area_type = str(row.get("AREA_TYPE", "")).strip()
    area = str(row.get("AREA", row.get("AREA_CODE", ""))).strip()
    if area_type == "2":
        fips = area.zfill(2)[:2]
        return fips in STATE_FIPS, fips
    if area.endswith("00000") and len(area) == 7:
        fips = area[:2]
        return fips in STATE_FIPS, fips
    return False, ""


def _load_bls_csv(csv_path: Path, soc_code: str) -> dict[str, dict]:
    results = {}
    with open(csv_path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            norm = {k.strip().upper().replace(" ", "_"): str(v) for k, v in row.items()}
            occ = norm.get("OCC_CODE", "").strip()
            if occ != soc_code:
                continue
            is_state, fips = _is_state_record(norm)
            if not is_state:
                continue
            abbr = STATE_FIPS[fips]
            results[abbr] = _bls_row_dict(abbr, fips, norm)
    return results


def _load_bls_xlsx(xlsx_path: Path, soc_code: str) -> dict[str, dict]:
    try:
        import openpyxl
    except ImportError:
        import subprocess
        subprocess.check_call([sys.executable, "-m", "pip", "install", "openpyxl"])
        import openpyxl

    wb = openpyxl.load_workbook(xlsx_path, read_only=True, data_only=True)
    ws = wb.active
    rows_iter = ws.iter_rows(values_only=True)
    headers_raw = next(rows_iter)
    headers = [
        str(h).strip().upper().replace(" ", "_") if h else ""
        for h in headers_raw
    ]

    results = {}
    for row_vals in rows_iter:
        row = dict(zip(headers, [
            str(v).strip() if v is not None else "" for v in row_vals
        ]))
        occ = row.get("OCC_CODE", "").strip()
        if occ != soc_code:
            continue
        is_state, fips = _is_state_record(row)
        if not is_state:
            continue
        abbr = STATE_FIPS[fips]
        results[abbr] = _bls_row_dict(abbr, fips, row)
    wb.close()
    return results


def _bls_row_dict(abbr: str, fips: str, row: dict) -> dict:
    return {
        "state_code": abbr,
        "state_fips": fips,
        "state_name": STATE_NAMES[abbr],
        "occ_code": row.get("OCC_CODE", "").strip(),
        "occ_title": row.get("OCC_TITLE", "").strip(),
        "total_employment": parse_numeric(row.get("TOT_EMP", "")),
        "mean_annual_wage": parse_numeric(row.get("A_MEAN", "")),
        "median_annual_wage": parse_numeric(row.get("A_MEDIAN", "")),
        "pct10_annual_wage": parse_numeric(row.get("A_PCT10", "")),
        "pct25_annual_wage": parse_numeric(row.get("A_PCT25", "")),
        "pct75_annual_wage": parse_numeric(row.get("A_PCT75", "")),
        "pct90_annual_wage": parse_numeric(row.get("A_PCT90", "")),
    }


def compute_metrics(
    bls_data: dict[str, dict],
    rpp_data: dict[str, float],
) -> list[dict]:
    """Join BLS and RPP, compute real salary and purchasing power index."""
    all_salaries = []
    all_rpps = []

    for abbr, bls_row in bls_data.items():
        fips = FIPS_BY_ABBR.get(abbr, "")
        rpp = rpp_data.get(fips)
        median = bls_row.get("median_annual_wage")
        if median is not None and rpp is not None:
            all_salaries.append(median)
            all_rpps.append(rpp)

    if not all_salaries:
        raise RuntimeError("No states with both salary and RPP data")

    avg_salary = sum(all_salaries) / len(all_salaries)
    avg_rpp = sum(all_rpps) / len(all_rpps)

    joined = []
    for abbr in sorted(STATE_NAMES.keys()):
        bls_row = bls_data.get(abbr)
        fips = FIPS_BY_ABBR.get(abbr, "")
        rpp = rpp_data.get(fips)

        entry: dict = {
            "state_code": abbr,
            "state_fips": fips,
            "state_name": STATE_NAMES[abbr],
            "is_dc": abbr == "DC",
        }

        if bls_row is None:
            entry.update({
                "data_available": False,
                "suppressed": True,
                "occ_code": None,
                "occ_title": None,
                "total_employment": None,
                "median_annual_wage": None,
                "mean_annual_wage": None,
                "pct10_annual_wage": None,
                "pct25_annual_wage": None,
                "pct75_annual_wage": None,
                "pct90_annual_wage": None,
                "rpp": rpp,
                "real_salary": None,
                "purchasing_power_index": None,
            })
        else:
            median = bls_row.get("median_annual_wage")
            real_salary = None
            ppi = None
            if median is not None and rpp is not None:
                real_salary = round(median / (rpp / 100), 2)
                salary_ratio = median / avg_salary
                rpp_ratio = rpp / avg_rpp
                ppi = round((salary_ratio / rpp_ratio) * 100, 2)

            entry.update({
                "data_available": median is not None and rpp is not None,
                "suppressed": median is None,
                **{k: bls_row.get(k) for k in (
                    "occ_code", "occ_title", "total_employment",
                    "median_annual_wage", "mean_annual_wage",
                    "pct10_annual_wage", "pct25_annual_wage",
                    "pct75_annual_wage", "pct90_annual_wage",
                )},
                "rpp": rpp,
                "real_salary": real_salary,
                "purchasing_power_index": ppi,
            })

        joined.append(entry)

    return joined


def validate_output(states: list[dict]) -> None:
    """Sanity checks."""
    state_codes = {s["state_code"] for s in states}
    expected = set(STATE_NAMES.keys())
    missing = expected - state_codes
    if missing:
        print(f"  WARNING: Missing states: {missing}")

    available = [s for s in states if s.get("data_available")]
    suppressed = [s for s in states if not s.get("data_available")]

    print(f"  States with data: {len(available)}")
    if suppressed:
        print(f"  Suppressed/unavailable ({len(suppressed)}): "
              f"{[s['state_code'] for s in suppressed]}")

    for s in available:
        if s["median_annual_wage"] == 0:
            print(f"  WARNING: {s['state_code']} zero median wage")
        if s["rpp"] and s["rpp"] == 0:
            print(f"  WARNING: {s['state_code']} zero RPP")

    ppis = [s["purchasing_power_index"] for s in available
            if s["purchasing_power_index"]]
    if ppis:
        print(f"  PPI range: {min(ppis):.1f} – {max(ppis):.1f}")
        print(f"  PPI mean:  {sum(ppis)/len(ppis):.1f}")


def main():
    print("=" * 60)
    print("CompCompass Data Pipeline v0.0.1")
    print("=" * 60)

    with open(OCCUPATIONS_FILE) as f:
        occupations = json.load(f)

    active = [o for o in occupations if o.get("active")]
    if not active:
        print("No active occupations configured.")
        sys.exit(1)

    print("\n[1/4] Fetching BLS OEWS data...")
    bls_year, bls_file = fetch_bls_oews()
    print(f"  Year: {bls_year}")

    print("\n[2/4] Fetching BEA RPP data...")
    rpp_year, rpp_data = fetch_bea_rpp()

    for occ in active:
        slug = occ["slug"]
        soc = occ["soc_code"]
        print(f"\n[3/4] Processing: {occ['display_name']} (SOC {soc})...")

        bls_data = load_bls_data(bls_file, soc)
        print(f"  Found {len(bls_data)} states in BLS data")

        states = compute_metrics(bls_data, rpp_data)

        print(f"\n[4/4] Validating {slug}...")
        validate_output(states)

        output = {
            "meta": {
                "version": "0.0.1",
                "occupation": occ,
                "bls_data_year": bls_year,
                "bea_rpp_year": rpp_year,
                "bls_source": "BLS Occupational Employment and Wage Statistics (OEWS)",
                "bea_source": "BEA Regional Price Parities (RPP), All Items",
                "bea_download_url": BEA_RPP_URL,
                "generated_by": "pipeline/fetch_and_process.py",
                "formulas": {
                    "real_salary": "median_annual_wage / (rpp / 100)",
                    "purchasing_power_index": "(salary / avg_salary) / (rpp / avg_rpp) * 100",
                },
            },
            "states": states,
        }

        out_path = PROCESSED_DIR / f"{slug}.json"
        with open(out_path, "w") as f:
            json.dump(output, f, indent=2)
        print(f"  Saved: {out_path}")

    print("\n" + "=" * 60)
    print("Pipeline complete.")


if __name__ == "__main__":
    main()
