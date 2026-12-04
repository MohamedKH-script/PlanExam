import { prisma } from "@/lib/db/prisma";
import type { CreateSubjectInput, UpdateSubjectInput } from "@/lib/validators/subjects";

const PALETTE = ["#1F6F8B", "#D4F23B", "#0B0D0E", "#8FA3AB", "#E8A33D", "#7B6CF6", "#E0645C", "#3FB68B"];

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