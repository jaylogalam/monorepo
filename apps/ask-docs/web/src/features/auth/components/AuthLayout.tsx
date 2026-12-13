import { useEffect, type ReactNode } from "react"

import { Wordmark } from "@/components/Wordmark"

import { BrandPanel } from "./BrandPanel"

/** Split screen: brand panel on the left, the form slot on the right. */
export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string
  /** Line shown under the promise in the brand panel. */
  description: string
  children: ReactNode
}) {
  useEffect(() => {
    document.title = `${title} – AskDocs`
  }, [title])

  return (
    <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">
      <BrandPanel description={description} />
      <main className="auth-dots flex flex-col items-center justify-center px-6 py-8 sm:px-8 sm:py-12">
        <div className="flex w-full max-w-md flex-col gap-6">
          <header className="flex flex-col gap-1 lg:hidden">
            <Wordmark />
            <p className="text-sm text-muted-foreground">
              Ask your documents. Get answers you can check.
            </p>
          </header>
          {children}
        </div>
      </main>
    </div>
  )
}
