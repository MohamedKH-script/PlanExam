import { z } from "zod";

export const USERS_PAGE_SIZE = 20;

export const listUsersQuerySchema = z.object({
    q: z.string().trim().max(100).optional().catch(undefined),
    status: z.enum(["all", "active", "suspended"]).catch("all"),
    page: z.coerce.number().int().min(1).catch(1),
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export const setSuspendedSchema = z.object({
    suspended: z.boolean({ error: "suspended must be true or false" }),
});