// Color helpers for runtime style props (charts, tinted badges).
// Category colors live in the mock seed as 6-digit hex values.

/** Returns an rgba() string for a #RRGGBB hex color at the given alpha (0..1). */
export function withAlpha(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
