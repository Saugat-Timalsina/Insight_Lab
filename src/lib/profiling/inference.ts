export const isMissing = (value: string) => value.trim() === "";
const decimal = /^[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:[eE][+-]?\d+)?$/;
export function numericValue(raw: string): number | null {
  const s = raw.trim();
  if (!decimal.test(s)) return null;
  const mantissa = s.replace(/^[+-]/, "").split(/[eE]/)[0]!;
  if (/^0\d/.test(mantissa)) return null;
  const v = Number(s);
  if (
    !Number.isFinite(v) ||
    (v === 0 && /[1-9]/.test(mantissa)) ||
    (Number.isInteger(v) && !Number.isSafeInteger(v))
  )
    return null;
  return v;
}
export function protectedNumber(raw: string): boolean {
  const s = raw.trim();
  if (!decimal.test(s)) return false;
  const mantissa = s.replace(/^[+-]/, "").split(/[eE]/)[0]!;
  const v = Number(s);
  return (
    /^0\d/.test(mantissa) ||
    (Number.isFinite(v) && Number.isInteger(v) && !Number.isSafeInteger(v))
  );
}
export function invalidNumber(raw: string): boolean {
  const s = raw.trim();
  const mantissa = s.replace(/^[+-]/, "").split(/[eE]/)[0]!;
  const v = Number(s);
  return decimal.test(s) && (!Number.isFinite(v) || (v === 0 && /[1-9]/.test(mantissa)));
}
export function validDate(raw: string): boolean {
  const s = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00.000Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
export const datePattern = (raw: string) => /^\d{4}-\d{2}-\d{2}$/.test(raw.trim());
export const booleanValue = (raw: string) => /^(true|false)$/i.test(raw.trim());
