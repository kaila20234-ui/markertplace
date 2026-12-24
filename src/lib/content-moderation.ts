// A starter list, not a comprehensive filter — the point is to catch obvious cases
// automatically and route them to a human, not to replace judgment entirely.
// Deliberately conservative: false positives just mean a quick admin review, not
// a blocked sale, so it's fine to err on the side of flagging.
const FLAGGED_TERMS = [
  "fake",
  "replica",
  "counterfeit",
  "stolen",
  "gun",
  "firearm",
  "ammunition",
  "explosive",
  "narcotic",
  "cocaine",
  "heroin",
  "prescription only",
  "wire transfer only",
  "western union",
  "guaranteed returns",
  "double your money"
];

export function scanForProhibitedContent(text: string): string[] {
  const lower = text.toLowerCase();
  return FLAGGED_TERMS.filter((term) => lower.includes(term));
}
