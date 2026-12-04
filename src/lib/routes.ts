export type AppRole = "STUDENT" | "ADMIN";

export function homePathFor(role: AppRole): string {
    return role === "ADMIN" ? "/admin/users" : "/dashboard";
}