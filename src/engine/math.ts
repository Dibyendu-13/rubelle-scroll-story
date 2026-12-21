export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** 0 at a, 1 at b, linear between. */
export const ramp = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));

/** Piecewise linear lookup through [x, y] pairs. */
export function mapLin(m: [number, number][], x: number): number {
  const first = m[0]!;
  if (x <= first[0]) return first[1];
  for (let i = 1; i < m.length; i++) {
    const b = m[i]!;
    if (x <= b[0]) {
      const a = m[i - 1]!;
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    }
  }
  return m[m.length - 1]![1];
}
