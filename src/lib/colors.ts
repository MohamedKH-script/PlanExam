/**
 * Soft palette for subjects. Only `bg` is stored in the database;
 * the matching `text` color is looked up from here.
 */
export const SUBJECT_COLORS = [
    { name: "Coral", bg: "#FEE2E2", text: "#991B1B" },
    { name: "Sky", bg: "#E0F2FE", text: "#075985" },
    { name: "Lime", bg: "#ECFCCB", text: "#3F6212" },
    { name: "Lavender", bg: "#F3E8FF", text: "#6B21A8" },
    { name: "Amber", bg: "#FEF3C7", text: "#92400E" },
    { name: "Teal", bg: "#CCFBF1", text: "#115E59" },
] as const;

function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
    const a = luminance(hexA);
    const b = luminance(hexB);
    const [hi, lo] = a > b ? [a, b] : [b, a];
    return (hi + 0.05) / (lo + 0.05);
}

const INK = "#0f1b22";
const WHITE = "#ffffff";

export function readableTextColor(hex: string): string {
    return contrastRatio(hex, WHITE) >= contrastRatio(hex, INK) ? WHITE : INK;
}

function findPaletteColor(bg: string) {
    return SUBJECT_COLORS.find((c) => c.bg.toLowerCase() === bg.toLowerCase());
}

export function subjectTextColor(bg: string): string {
    return findPaletteColor(bg)?.text ?? readableTextColor(bg);
}

export function subjectAccentColor(bg: string): string {
    return findPaletteColor(bg)?.text ?? bg;
}

/** The first palette color that is not in `used`; when all are taken, it starts over. */
export function pickSubjectColor(used: string[]): string {
    const taken = new Set(used.map((color) => color.toLowerCase()));
    const free = SUBJECT_COLORS.find((c) => !taken.has(c.bg.toLowerCase()));
    return (free ?? SUBJECT_COLORS[used.length % SUBJECT_COLORS.length]).bg;
}