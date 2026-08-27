import type { DataMeta } from "../types";

interface Props {
  meta: DataMeta;
}

export default function Methodology({ meta }: Props) {
  return (
    <section className="methodology">
      <h2>Methodology</h2>

      <div className="methodology-content">
        <div className="methodology-block">
          <h3>Data Sources</h3>
          <dl>
            <dt>Salary Data</dt>
            <dd>
              {meta.bls_source}, May {meta.bls_data_year} release.
              Occupation: {meta.occupation.bls_title} (SOC {meta.occupation.soc_code}).
            </dd>
            <dt>Cost of Living</dt>
            <dd>
              {meta.bea_source}, {meta.bea_rpp_year} vintage.
              RPP = 100 means national average price level.
            </dd>
          </dl>
        </div>

        <div className="methodology-block">
          <h3>Formulas</h3>
          <div className="formula">
            <div className="formula-name">Real Salary</div>
            <code>median_salary ÷ (RPP ÷ 100)</code>
            <p>
              Adjusts the nominal median salary for state-level price
              differences. A state with RPP 90 (10% below national average
              prices) yields a higher real salary.
            </p>
          </div>
          <div className="formula">
            <div className="formula-name">Purchasing Power Index</div>
            <code>(salary ÷ avg_salary) ÷ (RPP ÷ avg_RPP) × 100</code>
            <p>
              Compares each state's salary-to-cost ratio against the cross-state
              average. 100 = average purchasing power; above 100 = stronger;
              below 100 = weaker.
            </p>
          </div>
        </div>

        <div className="methodology-block proxy-note">
          <h3>Occupation Proxy Disclosure</h3>
          <p>{meta.occupation.proxy_note}</p>
        </div>

        <div className="methodology-block">
          <h3>Suppressed Data</h3>
          <p>
            BLS suppresses employment and wage estimates when data do not meet
            publication standards (e.g., insufficient sample size or employer
            confidentiality constraints). Suppressed states are shown in gray
            on the map and excluded from rankings. Suppressed values are never
            converted to zero.
          </p>
        </div>
      </div>
    </section>
  );
}
