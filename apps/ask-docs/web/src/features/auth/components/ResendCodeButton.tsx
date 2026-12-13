import { useResendCooldown } from "../hooks"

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

  if (remaining > 0) {
    const clock = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`
    return (
      <span className="text-[13px] text-muted-foreground tabular-nums">
        Resend code in {clock}
      </span>
    )
  }
  return (
    <button
      type="button"
      onClick={resend}
      className="cursor-pointer text-xs font-medium text-primary hover:underline"
    >
      Resend code
    </button>
  )
}
