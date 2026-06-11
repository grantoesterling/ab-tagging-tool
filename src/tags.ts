// The fixed set of 8 tags, bound to number keys 1-8 by their array order.
// PLACEHOLDERS — pending confirmation of the real 8 tags from the team.
export const TAGS = [
  "painterly",
  "minimal",
  "geometric",
  "abstract",
  "landscape",
  "figurative",
  "textural",
  "monochrome",
] as const;

export type Tag = (typeof TAGS)[number];

if (TAGS.length !== 8) {
  throw new Error(`Expected exactly 8 tags, got ${TAGS.length}`);
}
