import { z } from "zod";

const MIN_SLOT_MINUTES = 60;

const slot = z
    .object({
        dayOfWeek: z
            .number({ error: "Day of week is required" })
            .int()
            .min(0, { error: "Day of week must be between 0 (Monday) and 6 (Sunday)" })
            .max(6, { error: "Day of week must be between 0 (Monday) and 6 (Sunday)" }),
        startMinutes: z
            .number({ error: "Start time is required" })
            .int()
            .min(0, { error: "Start time must be between 0 and 1439 minutes" })
            .max(1439, { error: "Start time must be between 0 and 1439 minutes" }),
        endMinutes: z
            .number({ error: "End time is required" })
            .int()
            .min(1, { error: "End time must be between 1 and 1440 minutes" })
            .max(1440, { error: "End time must be between 1 and 1440 minutes" }),
    })
    .refine((s) => s.endMinutes > s.startMinutes, {
        error: "End time must be after start time",
        path: ["endMinutes"],
    })
    .refine((s) => s.endMinutes - s.startMinutes >= MIN_SLOT_MINUTES, {
        error: "A slot must last at least 60 minutes",
        path: ["endMinutes"],
    });

export const availabilitySchema = z.object({
    slots: z
        .array(slot, { error: "Slots must be a list" })
        .max(100, { error: "At most 100 slots" }),
});

export type AvailabilityInput = z.infer<typeof availabilitySchema>;