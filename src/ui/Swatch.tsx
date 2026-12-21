"use client";

/** A small glossy sphere in a flavour's colours. */
export function Swatch({ colors, size = 56 }: { colors: [string, string, string]; size?: number }) {
  const [hi, base, shadow] = colors;
  return (
    <span
      aria-hidden="true"
      className="pg-swatch"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 34% 30%, #fff 0 6%, ${hi} 14%, ${base} 52%, ${shadow} 100%)`,
      }}
    />
  );
}
