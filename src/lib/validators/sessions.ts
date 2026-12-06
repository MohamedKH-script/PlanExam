import { z } from "zod";

export const updateSessionSchema = z.object({
    status: z.enum(["PLANNED", "DONE", "MISSED"], {
        error: "Status must be PLANNED, DONE or MISSED",
    }),
});

export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;