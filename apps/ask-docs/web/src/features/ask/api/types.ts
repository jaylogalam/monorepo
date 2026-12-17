export type AskStatus =
  | "answered"
  | "not_in_documents"
  | "answers_unavailable"
  | "daily_limit_reached"
  | "exact_word_only"

export type Passage = {
  id: string
  index: number
  document_id: string
  title: string
  file_type: string
  page_number: number | null
  heading: string | null
  content: string
}

export type Citation = {
  index: number
  passage_id: string
  document_id: string
  title: string
  file_type: string
  page_number: number | null
  heading: string | null
}

export type AskMessage = {
  id: string
  question: string
  answer: string | null
  status: AskStatus
  notice: string | null
  citations: Citation[]
  passages: Passage[]
  created_at: string
}

export type ConversationSummary = {
  id: string
  title: string
  updated_at: string
  message_count: number
}

export type ConversationDetail = {
  id: string
  title: string
  created_at: string
  updated_at: string
  messages: AskMessage[]
}

export type AskQuota = { remaining: number; limit: number; resets_at: string }

export type DonePayload = {
  message_id: string
  status: AskStatus
  notice: string | null
  citations: Citation[]
  remaining_answers: number
  daily_limit: number
}

export type SseEvent =
  | {
      event: "meta"
      data: {
        conversation_id: string
        conversation_title: string
        created_at: string
      }
    }
  | { event: "passages"; data: { passages: Passage[] } }
  | { event: "token"; data: { text: string } }
  | { event: "done"; data: DonePayload }
  | { event: "error"; data: { detail: string } }
