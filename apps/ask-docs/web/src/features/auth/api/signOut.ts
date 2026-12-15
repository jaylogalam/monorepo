import { authClient } from "@/lib/auth"

/** Ends the Neon Auth session. Throws Neon Auth's error. */
export async function signOut(): Promise<void> {
  const { error } = await authClient.signOut()
  if (error) throw error
}
