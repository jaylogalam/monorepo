import { authClient } from "@/lib/auth"

interface SendCodeRequest {
  email: string
  purpose: "email-verification" | "forget-password"
}

/**
 * Asks Neon Auth to email a code. Ignores Neon Auth's own error so the form
 * never reveals which emails have accounts; network failures throw.
 */
export async function sendCode({
  email,
  purpose,
}: SendCodeRequest): Promise<void> {
  await authClient.emailOtp.sendVerificationOtp({ email, type: purpose })
}
