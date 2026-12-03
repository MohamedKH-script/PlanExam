import { prisma } from "@/lib/db/prisma";
import { hashPassword , verifyPassword } from "@/lib/auth/password";
import type {Role} from "@/lib/auth/session";
import type { LoginInput , SignupInput } from "@/lib/validators/auth";

export type RegisterResult ={ ok: true; user: { id: string; email: string } }
                            | { ok: false; error: "EMAIL_TAKEN" };
export type LoginResult =
    | { ok: true; user: { id: string; role: Role } }
    | { ok: false; error: "INVALID_CREDENTIALS" | "ACCOUNT_SUSPENDED" };

function isUniqueViolation(error: unknown):boolean{
    return typeof error === "object" && error !== null && "code" in error && error.code === "P2002" ;
}

export async function registerUser( input:SignupInput ): Promise<RegisterResult> {
    const existing = await prisma.user.findUnique({where: {email: input.email} , select:{id: true}});
    if (existing) return {ok:false , error:"EMAIL_TAKEN"};
    const passwordHash = await hashPassword(input.password);
    try{
        const user = await prisma.user.create({
            data:{
                firstName: input.firstName,
                lastName: input.lastName,
                email: input.email,
                passwordHash,
                major:input.major || null,
            },
            select:{id: true , email: true},
        });
        return {ok:true , user};
    }catch(error){
        if(isUniqueViolation(error))return {ok:false , error:"EMAIL_TAKEN"};
        throw error;
    }
}

let dummyHash: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
    dummyHash ??= hashPassword("this-is-not-a-real-password");
    return dummyHash;
}

export async function loginUser(input: LoginInput): Promise<LoginResult> {
    // This is the one query that needs the password hash. It never leaves this function.
    const user = await prisma.user.findUnique({
        where: { email: input.email },
        select: { id: true, passwordHash: true, role: true, suspended: true },
    });
    const hash = user ? user.passwordHash : await getDummyHash();
    const passwordOk = await verifyPassword(input.password, hash);

    // Same answer for "unknown email" and "wrong password".
    if (!user || !passwordOk) return { ok: false, error: "INVALID_CREDENTIALS" };

    // Checked after the password: only the real owner learns that the account is suspended.
    if (user.suspended) return { ok: false, error: "ACCOUNT_SUSPENDED" };

    return { ok: true, user: { id: user.id, role: user.role } };
}