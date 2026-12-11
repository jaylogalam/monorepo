import { Button } from "@workspace/ui/components/button"

import { useResendCooldown } from "../hooks/useResendCooldown"

/** "Resend code" with a countdown; the first code was just sent. */
export function ResendCodeButton({
  onResend,
}: {
  onResend: () => Promise<boolean>
}) {
  const { remaining, restart } = useResendCooldown(30)

  async function resend() {
    if (await onResend()) restart()
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="lg"
      className="w-full"
      disabled={remaining > 0}
      onClick={resend}
    >
      {remaining > 0 ? `Resend code in ${remaining}s` : "Resend code"}
    </Button>
  )
}
