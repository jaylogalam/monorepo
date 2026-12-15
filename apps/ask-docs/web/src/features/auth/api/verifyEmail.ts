import { authClient } from "@/lib/auth"

interface VerifyEmailRequest {
  email: string
  code: string
}

/** Confirms the emailed verification code with Neon Auth. Throws Neon Auth's error. */
export async function verifyEmail({
  email,
  code,
}: VerifyEmailRequest): Promise<void> {
  const { error } = await authClient.emailOtp.verifyEmail({ email, otp: code })
  if (error) throw error
}
