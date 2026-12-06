import { z } from "zod";

export const analyzeSchema = z.object({
    text: z
        .string({ error: "Describe your situation" })
        .trim()
        .min(10, { error: "Describe your situation in a few words" })
        .max(2000, { error: "Keep it under 2000 characters" }),
});

export type AnalyzeInput = z.infer<typeof analyzeSchema>;