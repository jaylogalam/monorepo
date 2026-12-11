export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={`font-heading text-xl font-semibold tracking-tight ${className ?? ""}`}
    >
      AskDocs
    </span>
  )
}

/** Left half of the split screen: wordmark, promise, and an index-card sketch. */
export function BrandPanel() {
  return (
    <aside
      aria-hidden="true"
      className="hidden flex-col justify-between gap-10 bg-primary p-10 text-primary-foreground md:flex"
    >
      <Wordmark className="text-2xl" />
      <svg
        viewBox="0 0 320 200"
        fill="none"
        stroke="currentColor"
        className="w-full max-w-sm self-center"
      >
        <rect x="24" y="8" width="272" height="150" rx="4" opacity="0.35" />
        <rect x="12" y="24" width="272" height="150" rx="4" opacity="0.6" />
        <rect
          x="0"
          y="40"
          width="272"
          height="150"
          rx="4"
          fill="var(--primary)"
        />
        <path d="M20 84h232M20 112h232M20 140h160" opacity="0.5" />
        <path d="M20 66h96" strokeWidth="3" />
        <rect x="196" y="126" width="56" height="28" rx="3" strokeWidth="2" />
        <path d="M208 140h32" strokeWidth="2" />
      </svg>
      <p className="max-w-xs font-heading text-3xl leading-tight font-medium">
        Ask your company's documents. Every answer cites its source.
      </p>
    </aside>
  )
}
