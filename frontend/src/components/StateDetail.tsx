import type { StateData } from "../types";
import {
  formatCurrency,
  formatIndex,
  formatRpp,
  formatEmployment,
} from "../utils/format";

interface Props {
  state: StateData;
  onClose: () => void;
}

export default function StateDetail({ state, onClose }: Props) {
  if (!state.data_available) {
    return (
      <div className="state-detail">
        <div className="detail-header">
          <h3>{state.state_name}{state.is_dc && " *"}</h3>
          <button className="close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <p className="suppressed-note">
          BLS has suppressed wage data for this occupation in {state.state_name},
          typically due to insufficient sample size or employer confidentiality.
        </p>
      </div>
    );
  }

  return (
    <div className="state-detail">
      <div className="detail-header">
        <h3>{state.state_name}{state.is_dc && " *"}</h3>
        <button className="close-btn" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-metric primary">
          <div className="metric-label">Purchasing Power Index</div>
          <div className="metric-value">{formatIndex(state.purchasing_power_index)}</div>
        </div>

        <div className="detail-metric">
          <div className="metric-label">Median Salary</div>
          <div className="metric-value">{formatCurrency(state.median_annual_wage)}</div>
        </div>

        <div className="detail-metric">
          <div className="metric-label">Real Salary</div>
          <div className="metric-value">{formatCurrency(state.real_salary)}</div>
        </div>

        <div className="detail-metric">
          <div className="metric-label">RPP (Cost of Living)</div>
          <div className="metric-value">{formatRpp(state.rpp)}</div>
        </div>

        <div className="detail-metric">
          <div className="metric-label">Employment</div>
          <div className="metric-value">{formatEmployment(state.total_employment)}</div>
        </div>

        <div className="detail-metric">
          <div className="metric-label">Mean Salary</div>
          <div className="metric-value">{formatCurrency(state.mean_annual_wage)}</div>
        </div>
      </div>

      <div className="wage-distribution">
        <div className="distribution-label">Wage Distribution</div>
        <div className="distribution-row">
          <span className="pct-label">10th</span>
          <span className="pct-value">{formatCurrency(state.pct10_annual_wage)}</span>
        </div>
        <div className="distribution-row">
          <span className="pct-label">25th</span>
          <span className="pct-value">{formatCurrency(state.pct25_annual_wage)}</span>
        </div>
        <div className="distribution-row highlight">
          <span className="pct-label">50th</span>
          <span className="pct-value">{formatCurrency(state.median_annual_wage)}</span>
        </div>
        <div className="distribution-row">
          <span className="pct-label">75th</span>
          <span className="pct-value">{formatCurrency(state.pct75_annual_wage)}</span>
        </div>
        <div className="distribution-row">
          <span className="pct-label">90th</span>
          <span className="pct-value">{formatCurrency(state.pct90_annual_wage)}</span>
        </div>
      </div>
    </div>
  );
}
