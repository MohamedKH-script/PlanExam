import { z } from "zod";
import { availabilitySchema } from "@/lib/validators/availability";
import { createSubjectSchema } from "@/lib/validators/subjects";

export const confirmAnalysisSchema = z
    .object({
        subjects: z.array(createSubjectSchema).max(20, { error: "At most 20 subjects" }),
        availability: availabilitySchema.shape.slots,
    })
    .superRefine((value, ctx) => {
        const names = value.subjects.map((subject) => subject.name.toLowerCase());
        if (new Set(names).size !== names.length) {
            ctx.addIssue({ code: "custom", message: "Two subjects have the same name", path: ["subjects"] });
        }
        if (value.subjects.length === 0 && value.availability.length === 0) {
            ctx.addIssue({
                code: "custom",
                message: "Add at least one subject or some free hours",
                path: ["subjects"],
            });
        }
    });

export type ConfirmAnalysisInput = z.infer<typeof confirmAnalysisSchema>;