import { useEffect } from "react"

export function ComingSoonPage({ title }: { title: string }) {
  useEffect(() => {
    document.title = `${title} — AskDocs`
  }, [title])
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-2 px-8 py-20 text-center">
      <h1 className="font-heading text-[28px] font-semibold">{title}</h1>
      <p className="text-muted-foreground">Coming soon.</p>
    </main>
  )
}
