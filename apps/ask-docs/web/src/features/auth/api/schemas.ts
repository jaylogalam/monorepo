import { z } from "zod"

const requiredEmailSchema = z
  .string()
  .trim()
  .pipe(z.email("Enter a valid email address."))

const newPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email.")
    .pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Enter your password."),
})

export const signUpSchema = z.object({
  email: requiredEmailSchema,
  password: newPasswordSchema,
})

export const verifyEmailSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
})

export const forgotPasswordSchema = z.object({
  email: requiredEmailSchema,
})

export const resetPasswordSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your email."),
  password: newPasswordSchema,
})

export type SignInValues = z.infer<typeof signInSchema>
export type SignUpValues = z.infer<typeof signUpSchema>
export type VerifyEmailValues = z.infer<typeof verifyEmailSchema>
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
