import type { ReactNode } from "react"
import { Link } from "react-router"

/** Inline text link in the design's label style. */
export function AuthSwitchLink({
  to,
  className,
  children,
}: {
  to: string
  className?: string
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      className={`text-xs font-medium text-primary hover:underline ${className ?? ""}`}
    >
      {children}
    </Link>
  )
}

/** Centered prompt under a form: "New to AskDocs? Create account". */
export function AuthPrompt({
  prompt,
  to,
  children,
}: {
  prompt: string
  to: string
  children: ReactNode
}) {
  return (
    <p className="text-center text-sm text-muted-foreground">
      {prompt}{" "}
      <AuthSwitchLink to={to} className="text-sm">
        {children}
      </AuthSwitchLink>
    </p>
  )
}
