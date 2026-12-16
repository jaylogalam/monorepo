export function CitationPreview() {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <span className="rounded-sm bg-primary/10 px-2 py-0.5 font-mono text-xs text-primary">
          1
        </span>
        <span className="text-sm font-medium text-foreground">
          Parental Leave Policy.pdf
        </span>
        <span className="text-xs text-muted-foreground">p. 12</span>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        &ldquo;Full-time employees are eligible for up to 16 weeks of paid
        parental leave...&rdquo;
      </p>
    </div>
  )
}
