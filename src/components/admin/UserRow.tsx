import { UserActions } from "@/components/admin/UserActions";
import { Chip } from "@/components/ui/Chip";
import type { AdminUserDTO } from "@/lib/admin";
import { formatExamDate as formatDate } from "@/lib/subjects";

export function UserRow({ user, isSelf }: { user: AdminUserDTO; isSelf: boolean }) {
    const name = `${user.firstName} ${user.lastName}`;
    // Only student accounts can be changed here, and never your own.
    const canChange = user.role === "STUDENT" && !isSelf;

    return (
        <li className="flex flex-col gap-3 rounded-2xl border border-white bg-white/70 p-4">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                        <span className="truncate">{name}</span>
                        {user.role === "ADMIN" && <Chip>Admin</Chip>}
                        {isSelf && <Chip>You</Chip>}
                        {user.suspended && (
                            <span className="rounded-full bg-danger-soft px-3 py-1 text-xs font-semibold text-danger">
                Suspended
              </span>
                        )}
                    </p>
                    <p className="truncate text-sm text-ink-secondary">{user.email}</p>
                </div>
                <p className="text-xs text-ink-secondary">
                    Joined {formatDate(user.createdAt)} · {user.subjectCount}{" "}
                    {user.subjectCount === 1 ? "subject" : "subjects"}
                    {user.major ? ` · ${user.major}` : ""}
                </p>
            </div>

            {canChange && <UserActions id={user.id} name={name} suspended={user.suspended} />}
        </li>
    );
}