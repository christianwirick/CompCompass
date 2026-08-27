export interface StateData {
  state_code: string;
  state_fips: string;
  state_name: string;
  is_dc: boolean;
  data_available: boolean;
  suppressed: boolean;
  occ_code: string | null;
  occ_title: string | null;
  total_employment: number | null;
  median_annual_wage: number | null;
  mean_annual_wage: number | null;
  pct10_annual_wage: number | null;
  pct25_annual_wage: number | null;
  pct75_annual_wage: number | null;
  pct90_annual_wage: number | null;
  rpp: number | null;
  real_salary: number | null;
  purchasing_power_index: number | null;
}

export interface OccupationConfig {
  slug: string;
  display_name: string;
  soc_code: string;
  bls_title: string;
  proxy_note: string;
  active: boolean;
}

export interface DataMeta {
  version: string;
  occupation: OccupationConfig;
  bls_data_year: string;
  bea_rpp_year: string;
  bls_source: string;
  bea_source: string;
  formulas: {
    real_salary: string;
    purchasing_power_index: string;
  };
}

export interface DataPayload {
  meta: DataMeta;
  states: StateData[];
}

export type SortField =
  | "state_name"
  | "purchasing_power_index"
  | "median_annual_wage"
  | "real_salary"
  | "rpp"
  | "total_employment";

export type SortDir = "asc" | "desc";
