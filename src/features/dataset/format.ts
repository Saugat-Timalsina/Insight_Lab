import type { Available } from "@/types/dataset";
export const numberFormat = {
  format(value: number) {
    const magnitude = Math.abs(value);
    return new Intl.NumberFormat("en-US", {
      maximumSignificantDigits: 7,
      notation:
        magnitude !== 0 && (magnitude < 1e-4 || magnitude >= 1e7)
          ? "scientific"
          : "standard",
    }).format(value);
  },
};
export function displayNumber(value: Available<number>) {
  return value.available ? numberFormat.format(value.value) : "Unavailable";
}
export function percent(part: number, total: number) {
  return total
    ? new Intl.NumberFormat("en-US", {
        style: "percent",
        maximumFractionDigits: 1,
      }).format(part / total)
    : "Unavailable";
}
export function shortValue(value: string, length = 35) {
  return value.length > length ? value.slice(0, length) + "…" : value;
}
