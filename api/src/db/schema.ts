export const id = { type: 'string', format: 'uuid' };
export const name = { type: 'string', minLength: 1, maxLength: 160, pattern: '\\S' };
export const cents = { type: 'integer', minimum: -1_000_000_000_000, maximum: 1_000_000_000_000 };
export function object(properties: Record<string, unknown>, required = Object.keys(properties)) {
  return { type: 'object', properties, required, additionalProperties: false };
}
