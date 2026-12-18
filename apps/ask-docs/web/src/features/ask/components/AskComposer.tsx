import { useState, type FormEvent, type KeyboardEvent } from "react"
import { ArrowUpIcon, Loader2Icon } from "lucide-react"

type Props = {
  variant: "empty" | "thread"
  busy: boolean
  /** Passages-only states search instead of answer. */
  passagesOnly?: boolean
  quota?: { remaining: number; limit: number } | null
  hideQuota?: boolean
  onSubmit: (question: string) => void
}

const LABEL = "Ask a question about your documents"

function SubmitButton({
  enabled,
  busy,
  label,
}: {
  enabled: boolean
  busy: boolean
  label: string
}) {
  return (
    <button
      type="submit"
      disabled={!enabled || busy}
      aria-label={busy ? "Answering" : label}
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded transition-colors ${
        enabled && !busy
          ? "bg-primary text-primary-foreground hover:bg-primary-container"
          : "cursor-not-allowed bg-surface-high text-muted-foreground opacity-60"
      }`}
    >
      {busy ? (
        <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <ArrowUpIcon className="size-4" aria-hidden="true" />
      )}
    </button>
  )
}

export function AskComposer({
  variant,
  busy,
  passagesOnly,
  quota,
  hideQuota,
  onSubmit,
}: Props) {
  const [value, setValue] = useState("")
  const enabled = value.trim().length > 0
  const label = passagesOnly ? "Search passages" : "Send question"
  const inputLabel = passagesOnly ? "Search passages" : LABEL

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (!enabled || busy) return
    onSubmit(value.trim())
    setValue("")
  }
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) submit(e)
  }

  const frame = variant === "thread" ? "bg-surface-low" : "bg-card"

  return (
    <form
      onSubmit={submit}
      className={`flex w-full flex-col gap-2 ${variant === "thread" ? "mt-auto pt-4" : "gap-3"}`}
    >
      <div
        className={`hidden items-center gap-2 rounded-md border p-1.5 focus-within:border-primary md:flex ${frame}`}
      >
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={LABEL}
          aria-label={inputLabel}
          className="w-full border-0 bg-transparent pl-2.5 text-base placeholder:text-outline focus:outline-none"
        />
        <SubmitButton enabled={enabled} busy={busy} label={label} />
      </div>
      <div
        className={`flex flex-col gap-2 rounded-md border p-2.5 focus-within:border-primary md:hidden ${frame}`}
      >
        <textarea
          rows={variant === "empty" ? 2 : 1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={LABEL}
          aria-label={`${inputLabel} (mobile)`}
          className="w-full resize-none border-0 bg-transparent p-1 text-sm placeholder:text-outline focus:outline-none"
        />
        <div className="flex items-center justify-between border-t pt-1">
          <span className="text-[13px] text-muted-foreground tabular-nums">
            {!hideQuota && quota
              ? `${quota.remaining} of ${quota.limit} left today`
              : ""}
          </span>
          <SubmitButton
            enabled={enabled}
            busy={busy}
            label={`${label} (mobile)`}
          />
        </div>
      </div>
      {!hideQuota && quota && (
        <span className="hidden px-1 text-[13px] text-muted-foreground tabular-nums md:block">
          {quota.remaining} of {quota.limit} answers left today
        </span>
      )}
    </form>
  )
}
