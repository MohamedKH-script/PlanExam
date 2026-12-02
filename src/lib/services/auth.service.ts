import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import type { SignupInput } from "@/lib/validators/auth";

export type RegisterResult ={ ok: true; user: { id: string; email: string } }
                            | { ok: false; error: "EMAIL_TAKEN" };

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