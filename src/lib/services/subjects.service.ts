import { prisma } from "@/lib/db/prisma";
import { SUBJECT_COLORS } from "@/lib/colors";
import type { CreateSubjectInput, UpdateSubjectInput } from "@/lib/validators/subjects";

export function listSubjects(userId: string) {
    return prisma.subject.findMany({ where: { userId }, orderBy: { examDate: "asc" } });
}

// Returns null when the subject does not exist or belongs to someone else.
export function findSubject(userId: string, id: string) {
    return prisma.subject.findFirst({ where: { id, userId } });
}

// The first palette color the user is not using yet; when all are taken, it starts over.
async function nextColor(userId: string): Promise<string> {
    const rows = await prisma.subject.findMany({ where: { userId }, select: { color: true } });
    const used = new Set(rows.map((row) => row.color.toLowerCase()));
    const free = SUBJECT_COLORS.find((c) => !used.has(c.bg.toLowerCase()));
    return (free ?? SUBJECT_COLORS[rows.length % SUBJECT_COLORS.length]).bg;
}

export async function createSubject(userId: string, input: CreateSubjectInput) {
    const color = input.color ?? (await nextColor(userId));
    return prisma.subject.create({ data: { ...input, color, userId } });
}

export async function updateSubject(userId: string, id: string, input: UpdateSubjectInput) {
    const existing = await prisma.subject.findFirst({ where: { id, userId }, select: { id: true } });
    if (!existing) return null;
    return prisma.subject.update({ where: { id }, data: input });
}

export async function deleteSubject(userId: string, id: string): Promise<boolean> {
    const { count } = await prisma.subject.deleteMany({ where: { id, userId } });
    return count > 0;
}