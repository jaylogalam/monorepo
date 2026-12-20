import { useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { useQueryClient } from "@tanstack/react-query"
import { AlertTriangleIcon, ClockIcon, InfoIcon } from "lucide-react"
import { toast } from "sonner"

import { AppShell } from "@/components/AppShell"
import { Spinner } from "@/components/ui/spinner"
import type { SessionUser } from "@/features/auth"
import { ApiError } from "@/lib/api"

import { askKeys, useAskQuota, useConversation } from "../api/ask-api"
import { streamAsk } from "../api/sse"
import type { AskMessage, AskQuota, SseEvent } from "../api/types"
import { AnswerTurn, type Turn } from "../components/AnswerTurn"
import { AskComposer } from "../components/AskComposer"
import { HistoryDrawer } from "../components/HistoryDrawer"

const SUGGESTIONS = [
  "How many weeks of parental leave do I get?",
  "What is the travel expense limit?",
  "How do I request a laptop?",
]

const icon = (Icon: typeof InfoIcon) => (
  <Icon className="size-4" aria-hidden="true" />
)

function fromMessage(m: AskMessage): Turn {
  return {
    key: m.id,
    question: m.question,
    createdAt: m.created_at,
    answer: m.answer ?? "",
    status: m.status,
    notice: m.notice,
    passages: m.passages,
    citations: m.citations,
  }
}

function notify(status: string, notice: string | null) {
  if (!notice) return
  if (status === "answers_unavailable")
    toast.warning(notice, { icon: icon(AlertTriangleIcon) })
  else if (status === "daily_limit_reached")
    toast.warning(notice, { icon: icon(ClockIcon) })
  else if (status === "exact_word_only")
    toast.info(notice, { icon: icon(InfoIcon) })
}

type LocalThread = { convId: string | null; turns: Turn[] }

export function AskPage({ user }: { user: SessionUser }) {
  const [params, setParams] = useSearchParams()
  const activeId = params.get("c")
  const queryClient = useQueryClient()
  const quota = useAskQuota()
  const [local, setLocal] = useState<LocalThread>({ convId: null, turns: [] })
  const [busy, setBusy] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const detail = useConversation(
    activeId && activeId !== local.convId ? activeId : null
  )

  useEffect(() => {
    document.title = "AskDocs"
    return () => abort.current?.abort()
  }, [])

  const turns: Turn[] =
    activeId === null
      ? local.convId === null
        ? local.turns
        : []
      : local.convId === activeId
        ? local.turns
        : (detail.data?.messages.map(fromMessage) ?? [])

  const reset = useCallback(
    (id: string | null) => {
      abort.current?.abort()
      setBusy(false)
      setLocal({ convId: null, turns: [] })
      setParams(id ? { c: id } : {})
    },
    [setParams]
  )

  const patch = (key: string, change: Partial<Turn>) =>
    setLocal((prev) => ({
      ...prev,
      turns: prev.turns.map((t) => (t.key === key ? { ...t, ...change } : t)),
    }))

  const submit = async (question: string) => {
    const key = crypto.randomUUID()
    const turn: Turn = {
      key,
      question,
      createdAt: new Date().toISOString(),
      answer: "",
      status: "streaming",
      notice: null,
      passages: null,
      citations: [],
    }
    setLocal({ convId: activeId, turns: [...turns, turn] })
    setBusy(true)
    const controller = new AbortController()
    abort.current = controller
    let text = ""

    const onEvent = (e: SseEvent) => {
      switch (e.event) {
        case "meta":
          setLocal((prev) => ({ ...prev, convId: e.data.conversation_id }))
          if (activeId !== e.data.conversation_id)
            setParams({ c: e.data.conversation_id }, { replace: true })
          break
        case "passages":
          patch(key, { passages: e.data.passages })
          break
        case "token":
          text += e.data.text
          patch(key, { answer: text })
          break
        case "done":
          patch(key, {
            status: e.data.status,
            notice: e.data.notice,
            citations: e.data.citations,
          })
          queryClient.setQueryData<AskQuota>(askKeys.quota, {
            remaining: e.data.remaining_answers,
            limit: e.data.daily_limit,
            resets_at: "00:00 PT",
          })
          notify(e.data.status, e.data.notice)
          void queryClient.invalidateQueries({
            queryKey: ["ask", "conversation"],
          })
          void queryClient.invalidateQueries({
            queryKey: askKeys.conversations,
          })
          break
        case "error":
          toast.error(e.data.detail)
          setLocal((prev) => ({
            ...prev,
            turns: prev.turns.filter((t) => t.key !== key),
          }))
          break
      }
    }

    try {
      await streamAsk(
        { question, conversationId: activeId },
        onEvent,
        controller.signal
      )
    } catch (error) {
      if (controller.signal.aborted) return
      toast.error(
        error instanceof ApiError ? error.message : "Something went wrong"
      )
      setLocal((prev) => ({
        ...prev,
        turns: prev.turns.filter((t) => t.key !== key),
      }))
    } finally {
      if (abort.current === controller) setBusy(false)
    }
  }

  const last = turns.at(-1)
  const passagesOnly =
    last !== undefined &&
    ["answers_unavailable", "daily_limit_reached", "exact_word_only"].includes(
      last.status
    )
  const hideQuota =
    last?.status === "answers_unavailable" || last?.status === "exact_word_only"
  const q = quota.data ?? null

  const loading = Boolean(activeId) && turns.length === 0 && detail.isPending
  const empty = turns.length === 0 && !loading

  return (
    <AppShell
      user={user}
      headerActions={
        <HistoryDrawer
          activeId={activeId}
          onSelect={(id) => reset(id)}
          onNew={() => reset(null)}
          onDeleted={(id) => id === activeId && reset(null)}
        />
      }
    >
      {empty ? (
        <main className="auth-dots mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-5 py-10 md:gap-8 md:px-8 md:py-20">
          <div className="flex flex-col gap-1.5 text-center md:gap-2">
            <h1 className="font-heading text-2xl font-semibold md:text-[28px] md:leading-9">
              Ask the library
            </h1>
            <p className="hidden text-base text-muted-foreground md:block">
              Get short answers cited from company policies, handbooks, and
              manuals.
            </p>
            <p className="text-sm text-muted-foreground md:hidden">
              Short answers cited from company documents.
            </p>
          </div>
          <AskComposer
            variant="empty"
            busy={busy}
            quota={q}
            onSubmit={submit}
          />
          <div className="flex w-full flex-col gap-2 pt-2 md:items-center md:gap-2.5">
            <span className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
              Try asking
            </span>
            <div className="flex flex-col divide-y border-t md:flex-row md:flex-wrap md:justify-center md:gap-x-6 md:gap-y-2 md:divide-y-0 md:border-0">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void submit(s)}
                  className="py-3 text-left text-sm text-primary hover:underline md:py-0"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </main>
      ) : (
        <main className="auth-dots mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-5 py-10 md:px-8">
          {loading && (
            <div className="flex flex-1 items-center justify-center">
              <Spinner className="size-6 text-primary" />
              <span className="sr-only">Loading conversation…</span>
            </div>
          )}
          {turns.map((t) => (
            <AnswerTurn key={t.key} turn={t} />
          ))}
          <AskComposer
            variant="thread"
            busy={busy}
            passagesOnly={passagesOnly}
            hideQuota={hideQuota}
            quota={q}
            onSubmit={submit}
          />
        </main>
      )}
    </AppShell>
  )
}
