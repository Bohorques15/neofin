// Minimal className joiner for conditional Uniwind classes.
// Falsy values are dropped; no conflict resolution is performed,
// so pass mutually exclusive classes through ternaries.
export function cn(...parts: ReadonlyArray<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
