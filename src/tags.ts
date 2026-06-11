// The fixed set of 8 tags, bound to number keys 1-8 by their array order.
// Confirmed with the team. Stored verbatim in labels.tag (case + spacing significant).
export const TAGS = [
  "Botanical",
  "Geometric",
  "Painterly",
  "Minimal",
  "Landscape",
  "Digital Remnants / Glitch",
  "Figurative",
  "Architectural",
] as const;

export type Tag = (typeof TAGS)[number];

if (TAGS.length !== 8) {
  throw new Error(`Expected exactly 8 tags, got ${TAGS.length}`);
}
