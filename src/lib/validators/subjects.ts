import { z } from "zod";

// "2026-12-17" or a full ISO string. Date-only values become UTC midnight,
// which is what the planning engine expects.
const examDate = z
    .string({ error: "Exam date is required" })
    .pipe(z.coerce.date({ error: "Enter a valid exam date" }));

const fields = {
    name: z
        .string({ error: "Name is required" })
        .trim()
        .min(1, { error: "Name is required" })
        .max(100, { error: "Name must be at most 100 characters" }),
    color: z
        .string({ error: "Color is required" })
        .regex(/^#[0-9a-fA-F]{6}$/, { error: "Color must look like #1F6F8B" }),
    coefficient: z
        .number({ error: "Coefficient is required" })
        .int({ error: "Coefficient must be a whole number" })
        .min(1, { error: "Coefficient must be at least 1" })
        .max(20, { error: "Coefficient must be at most 20" }),
    difficulty: z
        .number({ error: "Difficulty is required" })
        .int({ error: "Difficulty must be a whole number" })
        .min(1, { error: "Difficulty must be between 1 and 5" })
        .max(5, { error: "Difficulty must be between 1 and 5" }),
    examDate,
};

export const createSubjectSchema = z.object({ ...fields, color: fields.color.optional() });

export const updateSubjectSchema = z
    .object(fields)
    .partial()
    .refine((value) => Object.keys(value).length > 0, {
        error: "Provide at least one field to update",
    });

export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>;