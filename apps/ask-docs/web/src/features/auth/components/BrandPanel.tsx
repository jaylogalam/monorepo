import { Wordmark } from "@/components/Wordmark"

/** Left half of the split screen: wordmark, promise, and a per-page line. */
export function BrandPanel({ description }: { description: string }) {
  return (
    <aside className="hidden flex-col justify-between border-r bg-accent p-12 lg:flex">
      <Wordmark />
      <div className="my-auto flex max-w-md flex-col gap-6 py-12">
        <p
          role="presentation"
          className="font-heading text-[28px] leading-9 font-semibold tracking-tight text-balance"
        >
          Ask your documents. Get answers you can check.
        </p>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      <p className="text-[13px] text-muted-foreground">
        Internal knowledge library · Restricted to company staff
      </p>
    </aside>
  )
}
