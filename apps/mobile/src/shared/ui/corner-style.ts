/**
 * iOS's own corner shape. Tailwind has no utility for it, so every rounded
 * surface that is not a full circle passes this as a style.
 */
export const CORNER_STYLE = { borderCurve: "continuous" } as const;
