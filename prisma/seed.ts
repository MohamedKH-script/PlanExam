import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
    const adminEmail = process.env.ADMIN_EMAIL!.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD!;

    await prisma.user.upsert({
        where: { email: adminEmail },
        update: {},
        create: {
            firstName: "Admin",
            lastName: "PlanExam",
            email: adminEmail,
            passwordHash: await bcrypt.hash(adminPassword, 12),
            role: "ADMIN",
        },
    });
    const demoEmail = "Mohamed@demo.tn".trim().toLowerCase();
    const demoPassword = process.env.DEMO_PASSWORD;
    if (!demoPassword) return;

    const mohamed = await prisma.user.upsert({
        where: { email: demoEmail },
        update: {},
        create: {
            firstName: "Mohamed",
            lastName: "Demo",
            email: demoEmail,
            major: "CS",
            passwordHash: await bcrypt.hash(demoPassword, 12),
        },
    });

    const alreadySeeded = await prisma.subject.count({ where: { userId: mohamed.id } });
    if (alreadySeeded > 0) return;

    await prisma.subject.createMany({
        data: [
            { name: "Java Programming", color: "#1F6F8B", coefficient: 4, difficulty: 4, examDate: new Date("2026-12-17"), userId: mohamed.id },
            { name: "Databases",        color: "#D4F23B", coefficient: 3, difficulty: 3, examDate: new Date("2026-12-20"), userId: mohamed.id },
            { name: "Statistics",       color: "#0B0D0E", coefficient: 2, difficulty: 5, examDate: new Date("2026-12-24"), userId: mohamed.id },
            { name: "Networking",       color: "#8FA3AB", coefficient: 3, difficulty: 2, examDate: new Date("2026-12-28"), userId: mohamed.id },
        ],
    });
}

main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());