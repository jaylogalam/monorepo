import { useEffect, type ReactNode } from "react"

import { BrandPanel, Wordmark } from "./BrandPanel"

/** Split screen: brand panel on the left, the form slot on the right. */
export function AuthLayout({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  useEffect(() => {
    document.title = `${title} – AskDocs`
  }, [title])

  return (
    <div className="grid flex-1 md:grid-cols-[5fr_6fr]">
      <BrandPanel />
      <main className="flex items-center justify-center p-6 pb-20 sm:p-10">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <Wordmark className="text-primary md:hidden" />
          {children}
        </div>
      </main>
    </div>
  )
}
