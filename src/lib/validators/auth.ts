import { z } from "zod";
import {error} from "next/dist/build/output/log";

const email = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({error:"Enter a valid email address"}));

function name(label:string){
    return z.string({error:`${label} is required`})
        .trim()
        .min(1,{error:`${label} is required`})
        .max(60,{error:`${label} must be at most 60 characters`});
}

export const signupSchema = z.object({
    firstName: name("First Name"),
    lastName: name("Last Name"),
    email,
    password: z.string({error: "Password is required"})
        .min(8, {error: "Password must be at least 8 characters"})
        .max(72, {error: "Password must be at most 72 characters"}),
    major: z.string()
        .trim()
        .max(100, {error: "Major must be at most 100 characters"})
        .optional(),
})

export const loginSchema = z.object({
    email,
    password: z.string({error: "Password is required"})
        .min(1, {error: "Password is required"})
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;