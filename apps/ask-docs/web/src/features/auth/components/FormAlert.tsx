import { useState, type ReactNode } from "react"
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, XIcon } from "lucide-react"

const variants = {
  error: {
    icon: CircleAlertIcon,
    border: "border-l-destructive",
    text: "text-destructive",
  },
  notice: { icon: InfoIcon, border: "border-l-primary", text: "text-primary" },
  success: {
    icon: CircleCheckIcon,
    border: "border-l-success",
    text: "text-success",
  },
}

/** Top-right stack that holds the page's toasts. */
export function Toasts({ children }: { children: ReactNode }) {
  return (
    <div
      aria-live="polite"
      className="fixed top-6 right-6 z-50 flex w-80 max-w-[calc(100vw-3rem)] flex-col gap-2.5 empty:hidden"
    >
      {children}
    </div>
  )
}

/** Form-level message as a dismissible toast: errors are announced at once, the rest politely. */
export function FormAlert({
  variant,
  children,
}: {
  variant: keyof typeof variants
  children: ReactNode
}) {
  const [open, setOpen] = useState(true)
  if (!open) return null
  const { icon: Icon, border, text } = variants[variant]
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-[10px] border border-l-4 bg-card px-3.5 py-3 text-card-foreground shadow-md ${border}`}
    >
      <Icon className={`mt-0.5 size-4 shrink-0 ${text}`} aria-hidden="true" />
      <span className="flex-1 text-[13px] leading-[19px] text-foreground">
        {children}
      </span>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => setOpen(false)}
        className="shrink-0 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
      >
        <XIcon className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}
