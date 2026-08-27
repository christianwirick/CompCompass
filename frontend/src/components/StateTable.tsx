import { useState, useMemo } from "react";
import type { StateData, SortField, SortDir } from "../types";
import { formatCurrency, formatIndex, formatRpp, formatEmployment } from "../utils/format";
import { getPpiColor } from "../utils/colors";

interface Props {
  states: StateData[];
  selectedState: string | null;
  onSelectState: (code: string | null) => void;
  onHoverState: (code: string | null) => void;
}

const COLUMNS: { key: SortField; label: string; shortLabel: string }[] = [
  { key: "state_name", label: "State", shortLabel: "State" },
  { key: "purchasing_power_index", label: "PPI", shortLabel: "PPI" },
  { key: "median_annual_wage", label: "Median Salary", shortLabel: "Median" },
  { key: "real_salary", label: "Real Salary", shortLabel: "Real" },
  { key: "rpp", label: "RPP", shortLabel: "RPP" },
  { key: "total_employment", label: "Employment", shortLabel: "Emp." },
];

export default function StateTable({
  states,
  selectedState,
  onSelectState,
  onHoverState,
}: Props) {
  const [sortField, setSortField] = useState<SortField>("purchasing_power_index");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const sorted = useMemo(() => {
    const copy = [...states];
    copy.sort((a, b) => {
      const av = a[sortField];
      const bv = b[sortField];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      if (typeof av === "string" && typeof bv === "string") {
        return sortDir === "asc"
          ? av.localeCompare(bv)
          : bv.localeCompare(av);
      }
      const diff = (av as number) - (bv as number);
      return sortDir === "asc" ? diff : -diff;
    });
    return copy;
  }, [states, sortField, sortDir]);

  function handleSort(field: SortField) {
    if (field === sortField) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "state_name" ? "asc" : "desc");
    }
  }

  function renderSortIndicator(field: SortField) {
    if (field !== sortField) return null;
    return <span className="sort-indicator">{sortDir === "asc" ? " ↑" : " ↓"}</span>;
  }

  return (
    <div className="table-container">
      <div className="table-scroll">
        <table className="state-table">
          <thead>
            <tr>
              <th className="rank-col">#</th>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={`sortable ${col.key === sortField ? "active" : ""} col-${col.key}`}
                  onClick={() => handleSort(col.key)}
                >
                  <span className="col-full">{col.label}</span>
                  <span className="col-short">{col.shortLabel}</span>
                  {renderSortIndicator(col.key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((s, i) => (
              <tr
                key={s.state_code}
                className={`
                  ${s.state_code === selectedState ? "selected" : ""}
                  ${!s.data_available ? "unavailable" : ""}
                `}
                onClick={() =>
                  onSelectState(selectedState === s.state_code ? null : s.state_code)
                }
                onMouseEnter={() => onHoverState(s.state_code)}
                onMouseLeave={() => onHoverState(null)}
              >
                <td className="rank-col">{s.data_available ? i + 1 : "—"}</td>
                <td className="col-state_name">
                  <span className="state-name-text">
                    {s.state_name}
                    {s.is_dc && " *"}
                  </span>
                </td>
                <td className="col-purchasing_power_index">
                  {s.purchasing_power_index !== null ? (
                    <span className="ppi-cell">
                      <span
                        className="ppi-dot"
                        style={{ backgroundColor: getPpiColor(s.purchasing_power_index) }}
                      />
                      {formatIndex(s.purchasing_power_index)}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="col-median_annual_wage numeric">
                  {formatCurrency(s.median_annual_wage)}
                </td>
                <td className="col-real_salary numeric">
                  {formatCurrency(s.real_salary)}
                </td>
                <td className="col-rpp numeric">{formatRpp(s.rpp)}</td>
                <td className="col-total_employment numeric">
                  {formatEmployment(s.total_employment)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
