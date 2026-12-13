import { BookOpenIcon } from "lucide-react"

export function Wordmark({ className }: { className?: string }) {
  return (
    <div
      className={`flex items-center gap-2.5 text-primary ${className ?? ""}`}
    >
      <BookOpenIcon className="size-6 shrink-0" aria-hidden="true" />
      <span className="font-heading text-lg font-semibold">AskDocs</span>
    </div>
  )
}
