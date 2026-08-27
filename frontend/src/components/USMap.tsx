import { useEffect, useRef, useState, useCallback } from "react";
import {
  geoPath,
  geoAlbersUsa,
  type GeoPermissibleObjects,
} from "d3";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Feature, Geometry } from "geojson";
import type { StateData } from "../types";
import { getPpiColor, getPpiBins, UNAVAILABLE_COLOR, HOVER_COLOR, SELECTED_COLOR } from "../utils/colors";
import { formatCurrency, formatIndex, formatRpp } from "../utils/format";

// @ts-expect-error us-atlas ships JSON, not typed
import usTopoUrl from "us-atlas/states-10m.json?url";

interface Props {
  states: StateData[];
  selectedState: string | null;
  onSelectState: (code: string | null) => void;
  hoveredState: string | null;
  onHoverState: (code: string | null) => void;
}

interface StateFeature extends Feature<Geometry> {
  id: string;
  properties: { name: string };
}

const FIPS_TO_ABBR: Record<string, string> = {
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
};

export default function USMap({
  states,
  selectedState,
  onSelectState,
  hoveredState,
  onHoverState,
}: Props) {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [topoData, setTopoData] =
    useState<FeatureCollection<Geometry, StateFeature["properties"]> | null>(null);

  const stateMap = new Map(states.map((s) => [s.state_fips, s]));

  useEffect(() => {
    fetch(usTopoUrl)
      .then((r) => r.json())
      .then((topo: Topology) => {
        const geo = feature(
          topo,
          topo.objects.states as GeometryCollection
        ) as unknown as FeatureCollection<Geometry, StateFeature["properties"]>;
        setTopoData(geo);
      });
  }, []);

  const getColor = useCallback(
    (fips: string) => {
      const abbr = FIPS_TO_ABBR[fips.padStart(2, "0")];
      if (!abbr) return UNAVAILABLE_COLOR;
      const s = states.find((st) => st.state_code === abbr);
      if (!s || s.purchasing_power_index === null) return UNAVAILABLE_COLOR;
      return getPpiColor(s.purchasing_power_index);
    },
    [states]
  );

  const isUnavailable = useCallback(
    (fips: string) => {
      const abbr = FIPS_TO_ABBR[fips.padStart(2, "0")];
      if (!abbr) return true;
      const s = states.find((st) => st.state_code === abbr);
      return !s || s.purchasing_power_index === null;
    },
    [states]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent, fips: string) => {
      const abbr = FIPS_TO_ABBR[fips.padStart(2, "0")];
      if (abbr) onHoverState(abbr);
      const tooltip = tooltipRef.current;
      if (!tooltip) return;
      const s = stateMap.get(fips.padStart(2, "0"));
      if (!s) return;
      tooltip.style.display = "block";
      tooltip.style.left = `${e.clientX + 12}px`;
      tooltip.style.top = `${e.clientY - 10}px`;
    },
    [onHoverState, stateMap]
  );

  const handleMouseLeave = useCallback(() => {
    onHoverState(null);
    const tooltip = tooltipRef.current;
    if (tooltip) tooltip.style.display = "none";
  }, [onHoverState]);

  const handleClick = useCallback(
    (fips: string) => {
      const abbr = FIPS_TO_ABBR[fips.padStart(2, "0")];
      if (!abbr) return;
      onSelectState(selectedState === abbr ? null : abbr);
    },
    [selectedState, onSelectState]
  );

  if (!topoData) return <div className="map-loading">Loading map…</div>;

  const projection = geoAlbersUsa().fitSize([960, 600], topoData);
  const path = geoPath(projection);

  const hoveredData = hoveredState
    ? states.find((s) => s.state_code === hoveredState)
    : null;

  return (
    <div className="map-container">
      <svg
        viewBox="0 0 960 600"
        className="us-map"
        role="img"
        aria-label="U.S. choropleth map showing Purchasing Power Index by state"
      >
        <defs>
          <pattern
            id="hatch"
            patternUnits="userSpaceOnUse"
            width="6"
            height="6"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" fill={UNAVAILABLE_COLOR} />
            <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
          </pattern>
        </defs>
        <g>
          {topoData.features.map((feat) => {
            const fips = String(feat.id).padStart(2, "0");
            const abbr = FIPS_TO_ABBR[fips];
            const isSelected = abbr === selectedState;
            const isHovered = abbr === hoveredState;
            const unavail = isUnavailable(fips);

            let stroke = "rgba(255,255,255,0.12)";
            let strokeWidth = 0.5;
            if (isSelected) {
              stroke = SELECTED_COLOR;
              strokeWidth = 2.5;
            } else if (isHovered) {
              stroke = HOVER_COLOR;
              strokeWidth = 1.5;
            }

            return (
              <path
                key={fips}
                d={path(feat as GeoPermissibleObjects) || ""}
                fill={unavail ? "url(#hatch)" : getColor(fips)}
                stroke={stroke}
                strokeWidth={strokeWidth}
                className="state-path"
                onMouseMove={(e) => handleMouseMove(e, fips)}
                onMouseLeave={handleMouseLeave}
                onClick={() => handleClick(fips)}
                style={{ cursor: "pointer" }}
              />
            );
          })}
        </g>
      </svg>

      <div ref={tooltipRef} className="map-tooltip" style={{ display: "none" }}>
        {hoveredData && (
          <>
            <div className="tooltip-title">
              {hoveredData.state_name}
              {hoveredData.is_dc && " (DC)"}
            </div>
            {hoveredData.data_available ? (
              <div className="tooltip-body">
                <div>PPI: <strong>{formatIndex(hoveredData.purchasing_power_index)}</strong></div>
                <div>Median Salary: {formatCurrency(hoveredData.median_annual_wage)}</div>
                <div>Real Salary: {formatCurrency(hoveredData.real_salary)}</div>
                <div>RPP: {formatRpp(hoveredData.rpp)}</div>
              </div>
            ) : (
              <div className="tooltip-body suppressed">Data suppressed by BLS</div>
            )}
          </>
        )}
      </div>

      <MapLegend />
    </div>
  );
}

function MapLegend() {
  const bins = getPpiBins();
  const edges = [75, 85, 95, 105, 115, 125];

  return (
    <div className="map-legend">
      <div className="legend-label">Purchasing Power Index</div>
      <div className="legend-bar">
        {bins.map((bin, i) => (
          <div
            key={i}
            className="legend-swatch"
            style={{ backgroundColor: bin.color }}
          />
        ))}
      </div>
      <div className="legend-edges">
        {edges.map((edge) => (
          <span key={edge}>{edge}</span>
        ))}
      </div>
      <div className="legend-unavailable">
        <svg width="14" height="14">
          <defs>
            <pattern
              id="hatch-legend"
              patternUnits="userSpaceOnUse"
              width="4"
              height="4"
              patternTransform="rotate(45)"
            >
              <rect width="4" height="4" fill={UNAVAILABLE_COLOR} />
              <line x1="0" y1="0" x2="0" y2="4" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect width="14" height="14" rx="2" fill="url(#hatch-legend)" />
        </svg>
        <span>Data suppressed</span>
      </div>
    </div>
  );
}
