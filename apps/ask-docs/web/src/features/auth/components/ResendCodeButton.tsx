import { useEffect, useState } from "react"

type ResendCodeButtonProps = {
  onResend: () => Promise<boolean>
  initialSeconds?: number
  disabled?: boolean
}

function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

export function ResendCodeButton({
  onResend,
  initialSeconds = 60,
  disabled,
}: ResendCodeButtonProps) {
  const [remaining, setRemaining] = useState(initialSeconds)
  const [sending, setSending] = useState(false)

  const isCounting = remaining > 0

  useEffect(() => {
    if (!isCounting) return
    const timer = setInterval(() => {
      setRemaining((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [isCounting])

  async function handleClick() {
    if (sending || remaining > 0 || disabled) return
    setSending(true)
    try {
      const ok = await onResend()
      if (ok) setRemaining(initialSeconds)
    } finally {
      setSending(false)
    }
  }

  if (remaining > 0) {
    return (
      <span className="text-sm text-muted-foreground tabular-nums">
        Resend code in {formatCountdown(remaining)}
      </span>
    )
  }

  return (
    <button
      type="button"
      disabled={sending || disabled}
      onClick={handleClick}
      className="cursor-pointer text-sm font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
    >
      {sending ? "Sending…" : "Resend code"}
    </button>
  )
}
