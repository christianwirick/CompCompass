export function formatCurrency(value: number | null): string {
  if (value === null) return "—";
  return "$" + Math.round(value).toLocaleString("en-US");
}

export function formatIndex(value: number | null): string {
  if (value === null) return "—";
  return value.toFixed(1);
}

export function formatEmployment(value: number | null): string {
  if (value === null) return "—";
  return Math.round(value).toLocaleString("en-US");
}

export function formatRpp(value: number | null): string {
  if (value === null) return "—";
  return value.toFixed(1);
}
