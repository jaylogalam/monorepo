import { useEffect, useRef, type ReactNode } from "react"

/** Page `h1` and description; takes focus when the page opens. */
export function PageHeading({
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
    <header className="flex flex-col gap-1">
      <h1
        ref={ref}
        tabIndex={-1}
        className="font-heading text-2xl leading-8 font-semibold tracking-tight outline-none sm:text-[28px] sm:leading-9"
      >
        {title}
      </h1>
      {children && <p className="text-sm text-muted-foreground">{children}</p>}
    </header>
  )
}
