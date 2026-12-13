import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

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
      className="mt-2 w-full"
      disabled={busy || disabled}
    >
      {busy && (
        <Spinner data-icon="inline-start" aria-hidden role="presentation" />
      )}
      {busy ? busyLabel : children}
    </Button>
  )
}
