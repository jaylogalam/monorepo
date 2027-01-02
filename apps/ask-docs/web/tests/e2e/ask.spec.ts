import { expect, test, type Page } from "@playwright/test"

const FAKE_JWT = [
  Buffer.from(JSON.stringify({ alg: "EdDSA", typ: "JWT" })).toString(
    "base64url"
  ),
  Buffer.from(
    JSON.stringify({
      sub: "00000000-0000-0000-0000-000000000001",
      email: "sarah.chen@company.com",
      emailVerified: true,
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  ).toString("base64url"),
  "sig",
].join(".")

type PassageFixture = {
  id: string
  index: number
  document_id: string
  title: string
  file_type: string
  page_number: number | null
  heading: string | null
  content: string
}

const PASSAGE_1: PassageFixture = {
  id: "p-1",
  index: 1,
  document_id: "doc-1",
  title: "Parental Leave Policy.pdf",
  file_type: "pdf",
  page_number: 12,
  heading: null,
  content:
    "Full-time employees are eligible for up to 16 weeks of paid parental leave following the birth, adoption, or foster placement of a child.",
}

const PASSAGE_2: PassageFixture = {
  id: "p-2",
  index: 2,
  document_id: "doc-2",
  title: "Employee Handbook.docx",
  file_type: "docx",
  page_number: null,
  heading: "Parental leave",
  content:
    "Parental leave may be taken continuously or split into two separate blocks within 12 months of the qualifying event.",
}

const EIGHT_PASSAGES: PassageFixture[] = [
  PASSAGE_1,
  PASSAGE_2,
  ...Array.from({ length: 6 }, (_, i) => ({
    id: `p-${i + 3}`,
    index: i + 3,
    document_id: `doc-${i + 3}`,
    title: `Benefits Supplement ${i + 3}.md`,
    file_type: "md",
    page_number: null,
    heading: `Section ${i + 3}`,
    content: `Additional parental leave rule number ${i + 3}.`,
  })),
]

function sseFrame(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
}

async function mockAuth(
  page: Page,
  { email = "sarah.chen@company.com", role = "member", remaining = 27 } = {}
) {
  await page.route("**/get-session", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          id: "00000000-0000-0000-0000-000000000001",
          email,
          name: email.split("@")[0],
          emailVerified: true,
        },
        session: {
          id: "sess-1",
          userId: "00000000-0000-0000-0000-000000000001",
          token: FAKE_JWT,
          expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        },
      }),
    })
  )
  await page.route("**/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "m-1", email, role }),
    })
  )
  await page.route("**/ask/quota", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ remaining, limit: 30, resets_at: "00:00 PT" }),
    })
  )
  await page.route("**/conversations", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    })
  )
  await page.route("**/documents", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        documents: [],
        total: 0,
        max_documents: 1000,
        active_indexing: false,
      }),
    })
  })
}

test("8. Ask — Empty State (Desktop), role-aware nav, and account menu", async ({
  page,
}) => {
  await mockAuth(page, { role: "member", remaining: 27 })
  await page.goto("/")

  await expect(
    page.getByRole("heading", { name: "Ask the library" })
  ).toBeVisible()
  await expect(
    page.getByText(
      "Get short answers cited from company policies, handbooks, and manuals."
    )
  ).toBeVisible()
  await expect(page.getByText("27 of 30 answers left today")).toBeVisible()

  const nav = page.getByRole("navigation", { name: "Primary" })
  await expect(nav.getByRole("link", { name: "Ask" })).toBeVisible()
  await expect(nav.getByRole("link", { name: "Documents" })).toBeVisible()
  await expect(nav.getByRole("link", { name: "Members" })).toHaveCount(0)
  await expect(nav.getByRole("link", { name: "Usage" })).toHaveCount(0)

  const input = page.getByRole("textbox", {
    name: "Ask a question about your documents",
    exact: true,
  })
  const submit = page.getByRole("button", {
    name: "Send question",
    exact: true,
  })
  await expect(submit).toBeDisabled()
  await input.fill("   ")
  await expect(submit).toBeDisabled()
  await input.fill("Parental leave")
  await expect(submit).toBeEnabled()

  await expect(
    page.getByRole("button", {
      name: "How many weeks of parental leave do I get?",
    })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "What is the travel expense limit?" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "How do I request a laptop?" })
  ).toBeVisible()

  const accountBtn = page.getByRole("button", { name: "Account menu" })
  await accountBtn.click()
  await expect(page.getByRole("menu")).toBeVisible()
  await expect(page.getByText("sarah.chen@company.com")).toBeVisible()
  await expect(page.getByText("member")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menu")).toHaveCount(0)

  // Non-admin visiting /members redirects back to /, while /documents shows the Documents page.
  await page.goto("/members")
  await expect(page).toHaveURL(/\/$/)
  await nav.getByRole("link", { name: "Documents" }).click()
  await expect(
    page.getByRole("heading", { name: "Documents", exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole("heading", { name: "No documents yet" })
  ).toBeVisible()
})

test("admin sees Members and Usage nav links and can open them", async ({
  page,
}) => {
  await mockAuth(page, { email: "alex.rivera@company.com", role: "admin" })
  await page.route("**/members", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        members: [
          {
            id: "m-1",
            email: "alex.rivera@company.com",
            role: "admin",
            signed_in: true,
            created_at: "2026-12-17T10:00:00.000Z",
          },
        ],
      }),
    })
  })
  await page.goto("/")

  const nav = page.getByRole("navigation", { name: "Primary" })
  await expect(nav.getByRole("link", { name: "Members" })).toBeVisible()
  await expect(nav.getByRole("link", { name: "Usage" })).toBeVisible()
  await nav.getByRole("link", { name: "Members" }).click()
  await expect(page.getByRole("heading", { name: "Members" })).toBeVisible()
})

test("8a. Ask — Empty State (Mobile 375)", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await mockAuth(page, { remaining: 27 })
  await page.goto("/")

  await expect(
    page.getByRole("heading", { name: "Ask the library" })
  ).toBeVisible()
  await expect(
    page.getByText("Short answers cited from company documents.")
  ).toBeVisible()
  await expect(page.getByText("27 of 30 left today")).toBeVisible()

  const mobileInput = page.getByRole("textbox", {
    name: "Ask a question about your documents (mobile)",
  })
  const mobileSubmit = page.getByRole("button", {
    name: "Send question (mobile)",
  })
  await expect(mobileInput).toBeVisible()
  await expect(mobileSubmit).toBeDisabled()
  await mobileInput.fill("Travel policy")
  await expect(mobileSubmit).toBeEnabled()
})

test("9b. Ask — Streaming & Loading transitions to cited answer", async ({
  page,
}) => {
  await mockAuth(page, { remaining: 27 })

  // Drive /ask through controlled ReadableStream steps so loading and streaming states are observable.
  await page.addInitScript(() => {
    const g = globalThis as unknown as {
      fetch: typeof fetch
      __askStep1: () => void
      __askStep2: () => void
    }
    const origFetch = g.fetch.bind(g)
    g.fetch = async (input, init) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof Request
            ? input.url
            : String(input)
      if (!url.endsWith("/ask")) return origFetch(input, init)
      const enc = new TextEncoder()
      let ctrl!: ReadableStreamDefaultController<Uint8Array>
      const body = new ReadableStream<Uint8Array>({
        start(c) {
          ctrl = c
        },
      })
      const push = (event: string, data: unknown) =>
        ctrl.enqueue(
          enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        )
      push("meta", {
        conversation_id: "conv-stream",
        conversation_title: "What is the travel expense limit?",
        created_at: new Date().toISOString(),
      })
      g.__askStep1 = () => {
        push("passages", {
          passages: [
            {
              id: "p-travel",
              index: 1,
              document_id: "doc-travel",
              title: "Travel Policy.pdf",
              file_type: "pdf",
              page_number: 4,
              heading: null,
              content:
                "Domestic hotel stays are reimbursed up to $275 per night.",
            },
          ],
        })
        push("token", {
          text: "Domestic hotel stays are reimbursed up to $275 [1]",
        })
      }
      g.__askStep2 = () => {
        push("token", { text: " per night." })
        push("done", {
          message_id: "msg-1",
          status: "answered",
          notice: null,
          citations: [
            {
              index: 1,
              passage_id: "p-travel",
              document_id: "doc-travel",
              title: "Travel Policy.pdf",
              file_type: "pdf",
              page_number: 4,
              heading: null,
            },
          ],
          remaining_answers: 26,
          daily_limit: 30,
        })
        ctrl.close()
      }
      return new Response(body, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      })
    }
  })

  await page.goto("/")
  await page
    .getByRole("button", { name: "What is the travel expense limit?" })
    .click()

  await expect(page.getByText("Searching documents…")).toBeVisible()
  await expect(
    page.getByRole("region", { name: "Loading passages" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Answering" }).first()
  ).toBeDisabled()

  await page.evaluate(() =>
    (globalThis as unknown as { __askStep1: () => void }).__askStep1()
  )
  const streaming = page.getByRole("region", { name: "Streaming answer" })
  await expect(streaming).toBeVisible()
  await expect(
    streaming.getByText("Domestic hotel stays are reimbursed up to $275")
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Answering" }).first()
  ).toBeDisabled()

  await page.evaluate(() =>
    (globalThis as unknown as { __askStep2: () => void }).__askStep2()
  )
  await expect(page.getByRole("region", { name: "Answer" })).toBeVisible()
  await expect(page.getByText("1 matching passage")).toBeVisible()
  await expect(page.getByText("26 of 30 answers left today")).toBeVisible()
})

test("9. Ask — Cited Answer (Light) with citations, highlights, and Open PDF page", async ({
  page,
  context,
}) => {
  await mockAuth(page, { remaining: 27 })
  await page.route("**/ask", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body:
        sseFrame("meta", {
          conversation_id: "conv-1",
          conversation_title: "How many weeks of parental leave do I get?",
          created_at: new Date().toISOString(),
        }) +
        sseFrame("passages", { passages: EIGHT_PASSAGES }) +
        sseFrame("token", {
          text: "Full-time employees receive up to 16 weeks of paid parental leave [1], split into two blocks [2].",
        }) +
        sseFrame("done", {
          message_id: "m-1",
          status: "answered",
          notice: null,
          citations: [
            {
              index: 1,
              passage_id: "p-1",
              document_id: "doc-1",
              title: "Parental Leave Policy.pdf",
              file_type: "pdf",
              page_number: 12,
              heading: null,
            },
            {
              index: 2,
              passage_id: "p-2",
              document_id: "doc-2",
              title: "Employee Handbook.docx",
              file_type: "docx",
              page_number: null,
              heading: "Parental leave",
            },
          ],
          remaining_answers: 26,
          daily_limit: 30,
        }),
    })
  )
  await page.route("**/documents/doc-1/file", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        url: "https://files.example.test/leave.pdf?sig=1",
        file_type: "pdf",
        title: "Parental Leave Policy.pdf",
      }),
    })
  )
  await context.route("https://files.example.test/**", (route) =>
    route.fulfill({ status: 200, contentType: "text/plain", body: "pdf" })
  )

  await page.goto("/")
  await page
    .getByRole("button", { name: "How many weeks of parental leave do I get?" })
    .click()

  await expect(page.getByText("Sources")).toBeVisible()
  await expect(page.getByText("8 matching passages")).toBeVisible()
  await expect(
    page
      .locator("mark")
      .filter({ hasText: /parental/i })
      .first()
  ).toBeVisible()
  await expect(page.getByText("26 of 30 answers left today")).toBeVisible()
  await expect(page.getByRole("link", { name: "[1]" })).toHaveAttribute(
    "href",
    /#passage-.*-1$/
  )

  const [popup] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("button", { name: "Open source 1" }).click(),
  ])
  expect(popup.url()).toBe("https://files.example.test/leave.pdf?sig=1#page=12")
})

test("9a. Ask — Cited Answer (Dark)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await mockAuth(page, { remaining: 27 })
  await page.route("**/ask", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body:
        sseFrame("meta", {
          conversation_id: "conv-dark",
          conversation_title: "Parental leave",
          created_at: new Date().toISOString(),
        }) +
        sseFrame("passages", { passages: [PASSAGE_1] }) +
        sseFrame("token", {
          text: "Up to 16 weeks of paid parental leave [1].",
        }) +
        sseFrame("done", {
          message_id: "m-dark",
          status: "answered",
          notice: null,
          citations: [
            {
              index: 1,
              passage_id: "p-1",
              document_id: "doc-1",
              title: "Parental Leave Policy.pdf",
              file_type: "pdf",
              page_number: 12,
              heading: null,
            },
          ],
          remaining_answers: 26,
          daily_limit: 30,
        }),
    })
  )

  await page.goto("/")
  await expect(page.locator("html")).toHaveClass(/\bdark\b/)
  await page
    .getByRole("button", { name: "How many weeks of parental leave do I get?" })
    .click()
  await expect(
    page
      .getByRole("region", { name: "Answer" })
      .getByText("Up to 16 weeks of paid parental leave")
  ).toBeVisible()
  await expect(page.getByText("1 matching passage")).toBeVisible()
})

test("10. Ask — Not in Documents", async ({ page }) => {
  await mockAuth(page, { remaining: 26 })
  await page.route("**/ask", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body:
        sseFrame("meta", {
          conversation_id: "conv-none",
          conversation_title: "Electric bike commuting",
          created_at: new Date().toISOString(),
        }) +
        sseFrame("passages", {
          passages: [
            {
              id: "p-bike",
              index: 1,
              document_id: "doc-travel",
              title: "Travel Policy.pdf",
              file_type: "pdf",
              page_number: 9,
              heading: null,
              content:
                "Pre-tax commuting benefits cover public transit passes.",
            },
          ],
        }) +
        sseFrame("done", {
          message_id: "m-none",
          status: "not_in_documents",
          notice: null,
          citations: [],
          remaining_answers: 26,
          daily_limit: 30,
        }),
    })
  )

  await page.goto("/")
  await page
    .getByRole("textbox", {
      name: "Ask a question about your documents",
      exact: true,
    })
    .fill("Does the company reimburse electric bike commuting?")
  await page.getByRole("button", { name: "Send question", exact: true }).click()

  await expect(
    page.getByRole("heading", { name: "Not in the documents" })
  ).toBeVisible()
  await expect(
    page.getByRole("region", { name: "Closest passages" })
  ).toBeVisible()
  await expect(page.getByText("1 passage", { exact: true })).toBeVisible()
  await expect(page.getByRole("region", { name: "Answer" })).toHaveCount(0)
})

test("11a. Ask — Answers Unavailable (quota and outage toasts)", async ({
  page,
}) => {
  await mockAuth(page, { remaining: 27 })
  let call = 0
  await page.route("**/ask", (route) => {
    call += 1
    const notice =
      call === 1
        ? "Answers are unavailable until 00:00 PT. Showing matching passages only."
        : "Answers are unavailable right now. Showing matching passages only."
    return route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body:
        sseFrame("meta", {
          conversation_id: "conv-unavail",
          conversation_title: "Laptop",
          created_at: new Date().toISOString(),
        }) +
        sseFrame("passages", { passages: [PASSAGE_1] }) +
        sseFrame("done", {
          message_id: `m-${call}`,
          status: "answers_unavailable",
          notice,
          citations: [],
          remaining_answers: 27,
          daily_limit: 30,
        }),
    })
  })

  await page.goto("/")
  await page.getByRole("button", { name: "How do I request a laptop?" }).click()

  await expect(
    page.getByText(
      "Answers are unavailable until 00:00 PT. Showing matching passages only."
    )
  ).toBeVisible()
  await expect(page.getByRole("region", { name: "Passages" })).toBeVisible()
  await expect(page.getByRole("region", { name: "Answer" })).toHaveCount(0)
  await expect(page.getByText("27 of 30 answers left today")).toHaveCount(0)

  const searchInput = page.getByRole("textbox", {
    name: "Search passages",
    exact: true,
  })
  await searchInput.fill("laptop again")
  await page
    .getByRole("button", { name: "Search passages", exact: true })
    .click()
  await expect(
    page.getByText(
      "Answers are unavailable right now. Showing matching passages only."
    )
  ).toBeVisible()
})

test("11b. Ask — Daily Limit Reached", async ({ page }) => {
  await mockAuth(page, { remaining: 0 })
  await page.route("**/ask", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body:
        sseFrame("meta", {
          conversation_id: "conv-limit",
          conversation_title: "Travel limit",
          created_at: new Date().toISOString(),
        }) +
        sseFrame("passages", { passages: [PASSAGE_1] }) +
        sseFrame("done", {
          message_id: "m-limit",
          status: "daily_limit_reached",
          notice:
            "Daily question limit reached; resets at 00:00 PT. Showing matching passages only.",
          citations: [],
          remaining_answers: 0,
          daily_limit: 30,
        }),
    })
  )

  await page.goto("/")
  await page
    .getByRole("button", { name: "What is the travel expense limit?" })
    .click()

  await expect(
    page.getByText(
      "Daily question limit reached; resets at 00:00 PT. Showing matching passages only."
    )
  ).toBeVisible()
  await expect(page.getByText("0 of 30 answers left today")).toBeVisible()
  await expect(page.getByRole("region", { name: "Passages" })).toBeVisible()
})

test("11c. Ask — Exact-Word Search Only", async ({ page }) => {
  await mockAuth(page, { remaining: 27 })
  await page.route("**/ask", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body:
        sseFrame("meta", {
          conversation_id: "conv-fts",
          conversation_title: "parental leave",
          created_at: new Date().toISOString(),
        }) +
        sseFrame("passages", { passages: [PASSAGE_1] }) +
        sseFrame("done", {
          message_id: "m-fts",
          status: "exact_word_only",
          notice:
            "Search by meaning is unavailable until 00:00 PT. Exact-word search only.",
          citations: [],
          remaining_answers: 27,
          daily_limit: 30,
        }),
    })
  )

  await page.goto("/")
  await page
    .getByRole("textbox", {
      name: "Ask a question about your documents",
      exact: true,
    })
    .fill("parental leave")
  await page.getByRole("button", { name: "Send question", exact: true }).click()

  await expect(
    page.getByText(
      "Search by meaning is unavailable until 00:00 PT. Exact-word search only."
    )
  ).toBeVisible()
  await expect(page.getByRole("region", { name: "Passages" })).toBeVisible()
  await expect(page.getByRole("region", { name: "Answer" })).toHaveCount(0)
})

test("multi-turn follow-up, reload persistence, and history drawer switch/new/delete", async ({
  page,
}) => {
  await mockAuth(page, { remaining: 27 })
  const now = new Date().toISOString()
  let conversations = [
    {
      id: "conv-old",
      title: "Older travel thread",
      updated_at: now,
      message_count: 1,
    },
  ]
  const details: Record<string, unknown> = {
    "conv-old": {
      id: "conv-old",
      title: "Older travel thread",
      created_at: now,
      updated_at: now,
      messages: [
        {
          id: "m-old",
          question: "Older travel thread",
          answer: "Reimbursed up to $275 [1].",
          status: "answered",
          notice: null,
          citations: [],
          passages: [PASSAGE_1],
          created_at: now,
        },
      ],
    },
  }
  const askBodies: Array<{ question: string; conversation_id: string | null }> =
    []

  await page.unroute("**/conversations")
  await page.route("**/conversations", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(conversations),
    })
  )
  await page.route("**/conversations/*", (route) => {
    const id = route.request().url().split("/").pop() ?? ""
    if (route.request().method() === "DELETE") {
      conversations = conversations.filter((c) => c.id !== id)
      return route.fulfill({ status: 204, body: "" })
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(details[id]),
    })
  })

  await page.route("**/ask", async (route) => {
    const payload = route.request().postDataJSON() as {
      question: string
      conversation_id: string | null
    }
    askBodies.push(payload)
    const convId = payload.conversation_id ?? "conv-new"
    const msgId = `m-${askBodies.length}`
    const answer =
      askBodies.length === 1
        ? "Full-time employees get 16 weeks [1]."
        : "Yes, it can be split into two blocks [2]."
    const existing = details[convId] as { messages: unknown[] } | undefined
    const msg = {
      id: msgId,
      question: payload.question,
      answer,
      status: "answered",
      notice: null,
      citations: [],
      passages: [PASSAGE_1, PASSAGE_2],
      created_at: now,
    }
    if (!existing) {
      conversations = [
        {
          id: convId,
          title: payload.question,
          updated_at: now,
          message_count: 1,
        },
        ...conversations,
      ]
      details[convId] = {
        id: convId,
        title: payload.question,
        created_at: now,
        updated_at: now,
        messages: [msg],
      }
    } else {
      existing.messages.push(msg)
    }
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body:
        sseFrame("meta", {
          conversation_id: convId,
          conversation_title: payload.question,
          created_at: now,
        }) +
        sseFrame("passages", { passages: [PASSAGE_1, PASSAGE_2] }) +
        sseFrame("token", { text: answer }) +
        sseFrame("done", {
          message_id: msgId,
          status: "answered",
          notice: null,
          citations: [],
          remaining_answers: 27 - askBodies.length,
          daily_limit: 30,
        }),
    })
  })

  await page.goto("/")
  await page
    .getByRole("button", { name: "How many weeks of parental leave do I get?" })
    .click()
  await expect(page).toHaveURL(/\?c=conv-new$/)
  await expect(
    page.getByText("Full-time employees get 16 weeks [1].")
  ).toBeVisible()

  await page
    .getByRole("textbox", {
      name: "Ask a question about your documents",
      exact: true,
    })
    .fill("Can it be split?")
  await page.getByRole("button", { name: "Send question", exact: true }).click()
  await expect(
    page.getByText("Yes, it can be split into two blocks [2].")
  ).toBeVisible()
  expect(askBodies).toEqual([
    {
      question: "How many weeks of parental leave do I get?",
      conversation_id: null,
    },
    { question: "Can it be split?", conversation_id: "conv-new" },
  ])

  // Reloading restores both turns from Postgres.
  await page.reload()
  await expect(
    page.getByText("Full-time employees get 16 weeks [1].")
  ).toBeVisible()
  await expect(
    page.getByText("Yes, it can be split into two blocks [2].")
  ).toBeVisible()

  // History drawer: switch thread, delete active thread, start new thread.
  await page.getByRole("button", { name: "Conversation history" }).click()
  await expect(page.getByTestId("history-item")).toHaveCount(2)
  await page.getByRole("button", { name: /Older travel thread/ }).click()
  await expect(page).toHaveURL(/\?c=conv-old$/)
  await expect(page.getByText("Reimbursed up to $275 [1].")).toBeVisible()

  await page.getByRole("button", { name: "Conversation history" }).click()
  await page
    .getByTestId("history-item")
    .filter({ hasText: "Older travel thread" })
    .getByRole("button", { name: "Delete conversation" })
    .click()
  await expect(page).toHaveURL(/\/$/)
  await expect(
    page.getByRole("heading", { name: "Ask the library" })
  ).toBeVisible()

  await page
    .getByTestId("history-item")
    .filter({ hasText: "How many weeks of parental leave do I get?" })
    .getByRole("button")
    .first()
    .click()
  await expect(page).toHaveURL(/\?c=conv-new$/)

  await page.getByRole("button", { name: "Conversation history" }).click()
  await page.getByRole("button", { name: "New thread" }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(
    page.getByRole("heading", { name: "Ask the library" })
  ).toBeVisible()
})
