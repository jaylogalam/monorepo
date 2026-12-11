import { useEffect, useRef, type ReactNode } from "react"

/** Page `h1` and description; takes focus when the step changes. */
export function AuthHeading({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])

  return (
    <header className="flex flex-col gap-2">
      <h1
        ref={ref}
        tabIndex={-1}
        className="font-heading text-3xl font-semibold tracking-tight outline-none"
      >
        {title}
      </h1>
      {children && <p className="text-muted-foreground">{children}</p>}
    </header>
  )
}
