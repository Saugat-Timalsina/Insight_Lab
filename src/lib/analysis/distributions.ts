// Original scalar implementations of the incomplete-beta/gamma identities.
// Numerical convergence and supported tails are independently checked against SciPy.
const EPS = 2e-14,
  TINY = 1e-300,
  MAX_ITERATIONS = 10000;
export function logGamma(z: number): number {
  if (!Number.isFinite(z) || z <= 0)
    throw new Error("Gamma requires a positive finite argument.");
  if (z < 0.5)
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
  const c = [
    676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406,
    12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
  ];
  const x = z - 1;
  let series = 0.9999999999998099;
  for (let i = 0; i < c.length; i++) series += c[i]! / (x + i + 1);
  const t = x + 7.5;
  return 0.9189385332046727 + (x + 0.5) * Math.log(t) - t + Math.log(series);
}
function nonzero(x: number) {
  return Math.abs(x) < TINY ? (x < 0 ? -TINY : TINY) : x;
}
function betaFraction(a: number, b: number, x: number) {
  let c = 1,
    d = 1 / nonzero(1 - ((a + b) * x) / (a + 1)),
    h = d;
  for (let m = 1; m <= MAX_ITERATIONS; m++) {
    const m2 = 2 * m,
      aa = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 / nonzero(1 + aa * d);
    c = nonzero(1 + aa / c);
    h *= d * c;
    const bb = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 / nonzero(1 + bb * d);
    c = nonzero(1 + bb / c);
    const change = d * c;
    h *= change;
    if (Math.abs(change - 1) < EPS) return h;
  }
  throw new Error("Incomplete beta did not converge.");
}
function probability(x: number) {
  if (!Number.isFinite(x) || x < -1e-10 || x > 1 + 1e-10)
    throw new Error("Probability could not be represented reliably.");
  return Math.max(0, Math.min(1, x));
}
export function regularizedBeta(x: number, a: number, b: number): number {
  if (
    ![x, a, b].every(Number.isFinite) ||
    x < 0 ||
    x > 1 ||
    a <= 0 ||
    b <= 0 ||
    a > 40000 ||
    b > 40000
  )
    throw new Error("Unsupported beta arguments.");
  if (x === 0 || x === 1) return x;
  const front = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log1p(-x),
  );
  return probability(
    x < (a + 1) / (a + b + 2)
      ? (front * betaFraction(a, b, x)) / a
      : 1 - (front * betaFraction(b, a, 1 - x)) / b,
  );
}
export function gammaSurvival(a: number, x: number): number {
  if (![a, x].every(Number.isFinite) || a <= 0 || a > 40000 || x < 0)
    throw new Error("Unsupported gamma arguments.");
  if (x === 0) return 1;
  const logScale = a * Math.log(x) - x - logGamma(a);
  if (x < a + 1) {
    let term = 1 / a,
      sum = term;
    for (let i = 1; i <= MAX_ITERATIONS; i++) {
      term *= x / (a + i);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * EPS)
        return probability(1 - Math.exp(logScale) * sum);
    }
  } else {
    let b = x + 1 - a,
      c = 1 / TINY,
      d = 1 / nonzero(b),
      h = d;
    for (let i = 1; i <= MAX_ITERATIONS; i++) {
      const term = -i * (i - a);
      b += 2;
      d = 1 / nonzero(term * d + b);
      c = nonzero(b + term / c);
      const change = d * c;
      h *= change;
      if (Math.abs(change - 1) < EPS) return probability(Math.exp(logScale) * h);
    }
  }
  throw new Error("Incomplete gamma did not converge.");
}
export function studentSurvival(t: number, df: number) {
  if (!Number.isFinite(t) || !Number.isFinite(df) || df < 1 || df > 40000)
    throw new Error("Unsupported Student t arguments.");
  const ratio = Math.abs(t) / Math.sqrt(df),
    squared = ratio > 1e154 ? Infinity : ratio * ratio;
  const tail =
    Math.abs(t) <= 1
      ? 0.5 - 0.5 * regularizedBeta(squared / (1 + squared), 0.5, df / 2)
      : 0.5 * regularizedBeta(1 / (1 + squared), df / 2, 0.5);
  return t >= 0 ? tail : 1 - tail;
}
export function studentCritical(confidence: number, df: number) {
  if (![0.9, 0.95, 0.99].includes(confidence))
    throw new Error("Unsupported confidence level.");
  const target = (1 - confidence) / 2;
  let low = 0,
    high = 1;
  while (studentSurvival(high, df) > target) {
    high *= 2;
    if (high > 1e8) throw new Error("Critical value outside supported precision.");
  }
  for (let i = 0; i < 90; i++) {
    const middle = (low + high) / 2;
    if (studentSurvival(middle, df) > target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}
export function fSurvival(f: number, df1: number, df2: number) {
  if (
    ![f, df1, df2].every(Number.isFinite) ||
    f < 0 ||
    df1 < 1 ||
    df2 < 1 ||
    df1 > 40000 ||
    df2 > 40000
  )
    throw new Error("Unsupported F arguments.");
  const ratio = (df1 / df2) * f;
  return regularizedBeta(Number.isFinite(ratio) ? 1 / (1 + ratio) : 0, df2 / 2, df1 / 2);
}
export function chiSurvival(chi: number, df: number) {
  if (!Number.isFinite(chi) || chi < 0 || !Number.isInteger(df) || df < 1 || df > 81)
    throw new Error("Unsupported chi-square arguments.");
  return gammaSurvival(df / 2, chi / 2);
}
export const normalCritical = (confidence: number) => {
  const z = new Map([
    [0.9, 1.6448536269514722],
    [0.95, 1.959963984540054],
    [0.99, 2.5758293035489004],
  ]).get(confidence);
  if (z === undefined) throw new Error("Unsupported confidence level.");
  return z;
};
