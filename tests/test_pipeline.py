"""Tests for the data pipeline calculations and parsing."""

import json
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent


def load_processed_data():
    path = PROJECT_ROOT / "data" / "processed" / "data-analyst.json"
    if not path.exists():
        return None
    with open(path) as f:
        return json.load(f)


class TestProcessedData:
    """Validate the processed output JSON."""

    def setup_method(self):
        self.data = load_processed_data()
        if self.data is None:
            import pytest
            pytest.skip("Run `make data` first to generate processed data")

    def test_has_all_states(self):
        codes = {s["state_code"] for s in self.data["states"]}
        assert len(codes) == 51  # 50 states + DC

    def test_dc_labeled_separately(self):
        dc = [s for s in self.data["states"] if s["state_code"] == "DC"]
        assert len(dc) == 1
        assert dc[0]["is_dc"] is True

    def test_no_zero_salaries(self):
        for s in self.data["states"]:
            if s["data_available"]:
                assert s["median_annual_wage"] > 0, f"{s['state_code']} has zero median"
                assert s["mean_annual_wage"] > 0, f"{s['state_code']} has zero mean"

    def test_no_zero_rpp(self):
        for s in self.data["states"]:
            if s["rpp"] is not None:
                assert s["rpp"] > 0, f"{s['state_code']} has zero RPP"

    def test_real_salary_formula(self):
        for s in self.data["states"]:
            if s["data_available"]:
                expected = round(s["median_annual_wage"] / (s["rpp"] / 100), 2)
                assert s["real_salary"] == expected, (
                    f"{s['state_code']}: {s['real_salary']} != {expected}"
                )

    def test_ppi_range(self):
        ppis = [
            s["purchasing_power_index"]
            for s in self.data["states"]
            if s["purchasing_power_index"] is not None
        ]
        assert len(ppis) >= 45
        assert all(30 < p < 300 for p in ppis), "PPI values out of plausible range"

    def test_suppressed_states_have_nulls(self):
        for s in self.data["states"]:
            if not s["data_available"]:
                assert s["real_salary"] is None
                assert s["purchasing_power_index"] is None

    def test_meta_has_sources(self):
        meta = self.data["meta"]
        assert "bls_data_year" in meta
        assert "bea_rpp_year" in meta
        assert "occupation" in meta
        assert meta["occupation"]["soc_code"] == "15-2041"

    def test_no_placeholder_data(self):
        for s in self.data["states"]:
            if s["data_available"]:
                assert s["median_annual_wage"] != 50000, (
                    f"{s['state_code']} looks like placeholder data"
                )


class TestPipelineHelpers:
    """Test parsing utilities."""

    def test_parse_numeric_valid(self):
        from src.pipeline.fetch_and_process import parse_numeric
        assert parse_numeric("1,234") == 1234.0
        assert parse_numeric("56780") == 56780.0
        assert parse_numeric("99.5") == 99.5

    def test_parse_numeric_suppressed(self):
        from src.pipeline.fetch_and_process import parse_numeric
        assert parse_numeric("*") is None
        assert parse_numeric("**") is None
        assert parse_numeric("#") is None
        assert parse_numeric("(1)") is None
        assert parse_numeric("N/A") is None
        assert parse_numeric("") is None
        assert parse_numeric(None) is None
