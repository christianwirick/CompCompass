import { useState } from "react";
import USMap from "./components/USMap";
import StateTable from "./components/StateTable";
import StateDetail from "./components/StateDetail";
import Methodology from "./components/Methodology";
import type { DataPayload } from "./types";
import dataPayload from "../../data/processed/data-analyst.json";

const data = dataPayload as DataPayload;

export default function App() {
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const selectedData = selectedState
    ? data.states.find((s) => s.state_code === selectedState) ?? null
    : null;

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>CompCompass</h1>
          <p className="subtitle">
            Where does a {data.meta.occupation.display_name} have the strongest
            purchasing power?
          </p>
          <p className="data-vintage">
            Salary data: BLS OEWS May {data.meta.bls_data_year} · Cost of
            living: BEA RPP {data.meta.bea_rpp_year} · Occupation proxy:{" "}
            {data.meta.occupation.bls_title} (SOC{" "}
            {data.meta.occupation.soc_code})
          </p>
        </div>
      </header>

      <main>
        <section className="map-section">
          <USMap
            states={data.states}
            selectedState={selectedState}
            onSelectState={setSelectedState}
            hoveredState={hoveredState}
            onHoverState={setHoveredState}
          />
          {selectedData && (
            <StateDetail
              state={selectedData}
              onClose={() => setSelectedState(null)}
            />
          )}
        </section>

        <section className="table-section">
          <h2>State Rankings</h2>
          <StateTable
            states={data.states}
            selectedState={selectedState}
            onSelectState={setSelectedState}
            onHoverState={setHoveredState}
          />
        </section>

        <Methodology meta={data.meta} />
      </main>

      <footer className="app-footer">
        <p>
          CompCompass v{data.meta.version} · Data from{" "}
          <a
            href="https://www.bls.gov/oes/"
            target="_blank"
            rel="noopener noreferrer"
          >
            BLS OEWS
          </a>{" "}
          and{" "}
          <a
            href="https://www.bea.gov/data/prices-inflation/regional-price-parities-state-and-metro-area"
            target="_blank"
            rel="noopener noreferrer"
          >
            BEA RPP
          </a>
        </p>
      </footer>
    </div>
  );
}
