import type { ReactNode } from "react"

import { Wordmark } from "@/components/Wordmark"

type AuthLayoutProps = {
  description: string
  asideExtra?: ReactNode
  children: ReactNode
}

export function AuthLayout({
  description,
  asideExtra,
  children,
}: AuthLayoutProps) {
  return (
    <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">
      <header className="flex flex-col gap-2 border-b border-border bg-accent px-6 py-5 lg:hidden">
        <Wordmark />
        <p className="text-sm text-muted-foreground">
          Ask your documents. Get answers you can check.
        </p>
      </header>

      <aside className="hidden flex-col justify-between border-r border-border bg-accent px-12 py-12 lg:flex">
        <Wordmark />

        <div className="my-auto flex max-w-md flex-col gap-6 py-12">
          <p className="font-heading text-3xl leading-tight font-semibold tracking-tight text-balance text-foreground">
            Ask your documents. Get answers you can check.
          </p>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground">
            {description}
          </p>
          {asideExtra}
        </div>

        <p className="text-xs text-muted-foreground">
          Internal knowledge library · Restricted to company staff
        </p>
      </aside>

      <main className="flex items-center justify-center bg-background px-6 py-10 sm:px-8 lg:py-12">
        <div className="flex w-full max-w-md flex-col gap-6">{children}</div>
      </main>
    </div>
  )
}
