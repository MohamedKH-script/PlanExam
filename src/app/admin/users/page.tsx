import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/current-user";
import { listUsers } from "@/lib/services/admin.service";
import { listUsersQuerySchema } from "@/lib/validators/admin";
import { usersHref } from "@/lib/admin";
import { UserRow } from "@/components/admin/UserRow";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";

export const metadata: Metadata = { title: "Users — PlanExam admin" };

type Params = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Params> }) {
    const admin = await requireAdmin();
    const raw = await searchParams;
    const query = listUsersQuerySchema.parse({
        q: first(raw.q),
        status: first(raw.status),
        page: first(raw.page),
    });

    const result = await listUsers(query);
    // A page number past the end (for example after deleting the last user of a page): go to the last page.
    if (result.users.length === 0 && result.total > 0) {
        redirect(usersHref({ ...query, page: result.totalPages }));
    }

    const filtered = Boolean(query.q) || query.status !== "all";
    const from = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
    const to = Math.min(result.total, result.page * result.pageSize);

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight">Users</h1>
                <p className="mt-2 max-w-xl text-ink-secondary">
                    Suspending blocks an account right away and can be undone. Deleting is permanent.
                </p>
            </div>

            <Card>
                <form method="get" action="/admin/users" className="flex flex-wrap items-end gap-3">
                    <div className="min-w-56 flex-1">
                        <Field label="Search" name="q" defaultValue={query.q} placeholder="Name or email" maxLength={100} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor="status" className="text-sm font-medium">
                            Status
                        </label>
                        <select id="status" name="status" defaultValue={query.status} className="frosted-input">
                            <option value="all">All</option>
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                        </select>
                    </div>
                    <div className="flex gap-2">
                        <Button type="submit">Search</Button>
                        {filtered && (
                            <ButtonLink href="/admin/users" variant="frosted">
                                Reset
                            </ButtonLink>
                        )}
                    </div>
                </form>
            </Card>

            <section aria-labelledby="users-heading" className="flex flex-col gap-4">
                <h2 id="users-heading" className="text-sm text-ink-secondary">
                    {result.total === 0
                        ? filtered
                            ? "No users match your search."
                            : "No users yet."
                        : `Showing ${from}–${to} of ${result.total}`}
                </h2>

                {result.users.length > 0 && (
                    <ul className="flex flex-col gap-3">
                        {result.users.map((user) => (
                            <UserRow key={user.id} user={user} isSelf={user.id === admin.id} />
                        ))}
                    </ul>
                )}

                {result.totalPages > 1 && (
                    <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
                        {result.page > 1 ? (
                            <ButtonLink variant="frosted" href={usersHref({ ...query, page: result.page - 1 })}>
                                ← Previous
                            </ButtonLink>
                        ) : (
                            <span />
                        )}
                        <span className="text-sm text-ink-secondary">
              Page {result.page} of {result.totalPages}
            </span>
                        {result.page < result.totalPages ? (
                            <ButtonLink variant="frosted" href={usersHref({ ...query, page: result.page + 1 })}>
                                Next →
                            </ButtonLink>
                        ) : (
                            <span />
                        )}
                    </nav>
                )}
            </section>
        </div>
    );
}