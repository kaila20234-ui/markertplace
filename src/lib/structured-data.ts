export function serializeJsonLd(value: unknown) {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) throw new TypeError("JSON-LD data must be serializable.");
  return serialized.replace(/</g, "\\u003c");
}
