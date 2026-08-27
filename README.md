# CompCompass

<!-- repo-polish:start -->

[![CI](https://github.com/christianwirick/CompCompass/actions/workflows/ci.yml/badge.svg)](https://github.com/christianwirick/CompCompass/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.11%2B-blue)
![React](https://img.shields.io/badge/React-19-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)
![License](https://img.shields.io/github/license/christianwirick/CompCompass)
![Version](https://img.shields.io/badge/version-0.0.1-7D46D8)

**[Live Demo →](https://christianwirick.github.io/CompCompass/)**

![CompCompass dashboard](docs/screenshots/compcompass.png)

<!-- repo-polish:end -->

**Where does a Data Analyst's dollar go furthest?**

CompCompass maps purchasing power across U.S. states by combining federal salary data with regional price parities. It answers a simple question: after adjusting for cost of living, which states offer the strongest real compensation?

![Dark mode choropleth with diverging teal–purple scale](https://img.shields.io/badge/version-0.0.1-7D46D8)

---

## How It Works

| Step | What happens |
|------|-------------|
| **Fetch** | Downloads BLS OEWS wage data and BEA Regional Price Parities |
| **Join** | Matches states by FIPS code, computes real salary and a Purchasing Power Index |
| **Render** | Interactive choropleth map + ranked table, dark mode, binned diverging color scale |

**Purchasing Power Index** = _(state salary / avg salary) ÷ (state RPP / avg RPP) × 100_

- PPI > 100 → stronger than average (teal)
- PPI = 100 → national parity
- PPI < 100 → weaker than average (purple)

---

## Quick Start

```bash
make setup    # Python venv + frontend deps
make data     # Fetch and process government data
make dev      # Start dev server at localhost:5173
```

## Project Structure

```
CompCompass/
├── config/occupations.json       # Occupation definitions (SOC codes)
├── data/
│   ├── raw/                      # Downloaded files (gitignored)
│   └── processed/                # Pipeline output JSON
├── src/pipeline/
│   └── fetch_and_process.py      # Data pipeline
├── frontend/src/
│   ├── components/               # React components
│   ├── utils/                    # Color scale, formatting
│   └── types.ts                  # TypeScript interfaces
├── tests/test_pipeline.py
├── pyproject.toml
└── Makefile
```

## Data Sources

| Source | Dataset | Vintage |
|--------|---------|---------|
| [BLS OEWS](https://www.bls.gov/oes/) | Occupational Employment and Wage Statistics | May 2024 |
| [BEA RPP](https://www.bea.gov/data/prices-inflation/regional-price-parities-state-and-metro-area) | Regional Price Parities, All Items | 2024 |

## Occupation Proxy

Data Analyst is represented using **BLS SOC 15-2041 (Statisticians)** — the closest available match in the Standard Occupational Classification system. The architecture supports adding more occupations via `config/occupations.json`.

## Commands

| Command | Description |
|---------|-------------|
| `make setup` | Create Python venv, install frontend deps |
| `make data` | Run data pipeline |
| `make dev` | Start Vite dev server |
| `make build` | Production build |
| `make test` | Run Python tests |
| `make typecheck` | TypeScript type check |
| `make clean` | Remove generated data and build artifacts |

## Tech Stack

- **Pipeline** — Python 3.11+, requests, openpyxl
- **Frontend** — React, TypeScript, Vite, D3
- **Data** — Static JSON, no backend

---

_4 states (AR, ID, SD, WY) are suppressed by BLS due to insufficient sample size and shown with a hatch pattern on the map._
