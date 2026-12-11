import type { ReactNode } from "react"

import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"

export function SubmitButton({
  busy,
  busyLabel,
  disabled,
  children,
}: {
  busy: boolean
  busyLabel: string
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <Button
      type="submit"
      size="lg"
      className="w-full"
      disabled={busy || disabled}
    >
      {busy && (
        <Spinner data-icon="inline-start" aria-hidden role="presentation" />
      )}
      {busy ? busyLabel : children}
    </Button>
  )
}
