import { authClient } from "@/lib/auth"

interface SignUpRequest {
  name: string
  email: string
  password: string
}

/** Creates a Neon Auth account; Neon Auth emails a verification code. Throws Neon Auth's error. */
export async function signUp({
  name,
  email,
  password,
}: SignUpRequest): Promise<void> {
  const { error } = await authClient.signUp.email({
    email,
    password,
    name: name ? name : email.split("@")[0],
  })

  if (error) throw error
}
