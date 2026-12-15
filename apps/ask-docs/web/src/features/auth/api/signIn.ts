import { authClient } from "@/lib/auth"

interface SignInRequest {
  email: string
  password: string
}

/**
 * Neon Auth sign-in. "unverified" means Neon Auth refused it and sent a new
 * code; any other failure throws Neon Auth's error.
 */
export async function signIn({
  email,
  password,
}: SignInRequest): Promise<"signed-in" | "unverified"> {
  const { error } = await authClient.signIn.email({ email, password })
  if (!error) return "signed-in"

  // Check error code
  const code = error.code?.toUpperCase()
  if (code === "EMAIL_NOT_CONFIRMED" || code === "EMAIL_NOT_VERIFIED")
    return "unverified"

  throw error
}
