import { authClient } from "@/lib/auth"

interface ResetPasswordRequest {
  email: string
  code: string
  password: string
}

/** Sets a new password with the emailed reset code. Throws Neon Auth's error. */
export async function resetPassword({
  email,
  code,
  password,
}: ResetPasswordRequest): Promise<void> {
  const { error } = await authClient.emailOtp.resetPassword({
    email,
    otp: code,
    password,
  })

  if (error) throw error
}
