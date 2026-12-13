import { authClient } from "@/lib/auth"

/** Ends the Neon Auth session. */
export async function signOut() {
  await authClient.signOut()
}
