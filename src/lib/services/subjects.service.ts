import { prisma } from "@/lib/db/prisma";
import type { CreateSubjectInput, UpdateSubjectInput } from "@/lib/validators/subjects";
import { SUBJECT_COLORS } from "@/lib/subjects";
const PALETTE = SUBJECT_COLORS;

export function listSubjects(userId: string) {
    return prisma.subject.findMany({ where: { userId }, orderBy: { examDate: "asc" } });
}

export async function createSubject(userId: string, input: CreateSubjectInput) {
    const count = await prisma.subject.count({ where: { userId } });
    return prisma.subject.create({
        data: { ...input, color: input.color ?? PALETTE[count % PALETTE.length], userId },
    });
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

export function findSubject(userId: string, id: string) {
    return prisma.subject.findFirst({ where: { id, userId } });
}