import { z } from "zod";

const email = z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({error:"Enter a valid email address"}));

export function name(label:string){
    return z.string({error:`${label} is required`})
        .trim()
        .min(1,{error:`${label} is required`})
        .max(60,{error:`${label} must be at most 60 characters`});
}

// Shared by sign up and by the change-password form: 72 is the bcrypt limit.
export const newPassword = z.string({error: "Password is required"})
    .min(8, {error: "Password must be at least 8 characters"})
    .max(72, {error: "Password must be at most 72 characters"});

export const signupSchema = z.object({
    firstName: name("First Name"),
    lastName: name("Last Name"),
    email,
    password: newPassword,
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