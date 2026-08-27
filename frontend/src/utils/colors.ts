const PPI_BINS: { max: number; color: string; label: string }[] = [
  { max: 75,  color: "#A98AEC", label: "< 75" },
  { max: 85,  color: "#7D46D8", label: "75–85" },
  { max: 95,  color: "#4E3A7A", label: "85–95" },
  { max: 105, color: "#3A3552", label: "95–105" },
  { max: 115, color: "#2E6B68", label: "105–115" },
  { max: 125, color: "#00A892", label: "115–125" },
  { max: Infinity, color: "#6FDCC4", label: "> 125" },
];

export function getPpiColor(ppi: number): string {
  for (const bin of PPI_BINS) {
    if (ppi < bin.max) return bin.color;
  }
  return PPI_BINS[PPI_BINS.length - 1].color;
}

export function getPpiBins() {
  return PPI_BINS;
}

export const UNAVAILABLE_COLOR = "#302E45";
export const HOVER_COLOR = "#C0E021";
export const SELECTED_COLOR = "#C0E021";
