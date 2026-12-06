import { describe, it, expect } from "vitest";
import {
    SUBJECT_COLORS,
    contrastRatio,
    readableTextColor,
    subjectAccentColor,
    subjectTextColor,
    pickSubjectColor,
} from "@/lib/colors";

describe("SUBJECT_COLORS", () => {
    it("has readable text on every background (WCAG AA, 4.5:1)", () => {
        for (const c of SUBJECT_COLORS) {
            expect(contrastRatio(c.text, c.bg)).toBeGreaterThanOrEqual(4.5);
        }
    });

    it("uses valid, unique #RRGGBB colors that the API accepts", () => {
        const backgrounds = SUBJECT_COLORS.map((c) => c.bg.toLowerCase());
        expect(new Set(backgrounds).size).toBe(backgrounds.length);
        for (const c of SUBJECT_COLORS) {
            expect(c.bg).toMatch(/^#[0-9a-fA-F]{6}$/);
            expect(c.text).toMatch(/^#[0-9a-fA-F]{6}$/);
        }
    });
});

describe("subjectTextColor and subjectAccentColor", () => {
    it("look palette colors up, ignoring case", () => {
        expect(subjectTextColor("#FEE2E2")).toBe("#991B1B");
        expect(subjectTextColor("#fee2e2")).toBe("#991B1B");
        expect(subjectAccentColor("#e0f2fe")).toBe("#075985");
    });

    it("keep older custom colors readable", () => {
        expect(subjectTextColor("#1F6F8B")).toBe("#ffffff");
        expect(subjectAccentColor("#1F6F8B")).toBe("#1F6F8B");
    });
});

describe("readableTextColor", () => {
    it("uses dark text on light colors and white on dark ones", () => {
        expect(readableTextColor("#D4F23B")).toBe("#0f1b22");
        expect(readableTextColor("#0B0D0E")).toBe("#ffffff");
        expect(readableTextColor("#1F6F8B")).toBe("#ffffff");
    });
});

describe("pickSubjectColor", () => {
    it("starts with the first palette color", () => {
        expect(pickSubjectColor([])).toBe("#FEE2E2");
    });

    it("skips colors already in use, ignoring case", () => {
        expect(pickSubjectColor(["#fee2e2", "#E0F2FE"])).toBe("#ECFCCB");
    });

    it("starts over when every color is taken", () => {
        const all = SUBJECT_COLORS.map((c) => c.bg);
        expect(pickSubjectColor(all)).toBe("#FEE2E2");
        expect(pickSubjectColor([...all, "#FEE2E2"])).toBe("#E0F2FE");
    });
});