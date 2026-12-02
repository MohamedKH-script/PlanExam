import { z } from "zod";
import { signupSchema } from "@/lib/validators/auth";
import { registerUser } from "@/lib/services/auth.service";

export async function POST(request: Request){
    let body: unknown;
    try{
        body = await request.json();
    }catch{
        return Response.json({error:"Invalid JSON body"} , {status: 400});
    }
    const parsed = signupSchema.safeParse(body);
    if(!parsed.success){
        return Response.json({error:"Invalid data" , fields: z.flattenError(parsed.error).fieldErrors},
            {status: 400});
    }

    try{
        const result = await registerUser(parsed.data);
        if(!result.ok){
            return Response.json({error:"This email is already registered"} , {status: 409});
        }
        return Response.json({user: result.user} , {status: 201});
    }catch (error){
        console.error("Sign up failed", error);
        return Response.json({error:"Something went wrong"} , {status: 500});
    }
}