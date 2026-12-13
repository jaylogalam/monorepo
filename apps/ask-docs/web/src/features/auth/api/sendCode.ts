import { attempt, authClient, isNetwork } from "@/lib/auth"

import type { CodePurpose, Result } from "../types"

/**
 * Asks Neon Auth to email a code. Succeeds for every email unless the network
 * fails, so the form never reveals which emails have accounts.
 */
export async function sendCode(
  email: string,
  purpose: CodePurpose
): Promise<Result> {
  const failure = await attempt(() =>
    authClient.emailOtp.sendVerificationOtp({ email, type: purpose })
  )
  return failure && isNetwork(failure)
    ? { ok: false, code: "network" }
    : { ok: true, data: undefined }
}
