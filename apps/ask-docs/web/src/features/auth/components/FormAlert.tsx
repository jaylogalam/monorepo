import type { ReactNode } from "react"
import { CircleAlertIcon, InfoIcon } from "lucide-react"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"

/** Form-level message: errors are announced at once, notices politely. */
export function FormAlert({
  variant,
  children,
}: {
  variant: "error" | "notice"
  children: ReactNode
}) {
  const error = variant === "error"
  return (
    <Alert
      variant={error ? "destructive" : "default"}
      role={error ? "alert" : "status"}
    >
      {error ? <CircleAlertIcon /> : <InfoIcon />}
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}
