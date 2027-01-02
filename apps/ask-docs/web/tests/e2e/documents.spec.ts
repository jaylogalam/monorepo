import { expect, test, type Page } from "@playwright/test"

type DocFixture = {
  id: string
  title: string
  file_type: "pdf" | "docx" | "txt" | "md"
  page_count: number | null
  status:
    | "ready"
    | "replacing"
    | "indexing"
    | "queued"
    | "waiting_for_quota"
    | "failed"
  progress: number | null
  error_reason: string | null
  last_replacement_error: {
    job_id: string
    reason: string
    failed_at: string
  } | null
  created_at: string
  updated_at: string
}

const NOW = "2026-10-14T12:00:00.000Z"

const FAKE_JWT = [
  Buffer.from(JSON.stringify({ alg: "EdDSA", typ: "JWT" })).toString(
    "base64url"
  ),
  Buffer.from(
    JSON.stringify({
      sub: "00000000-0000-0000-0000-000000000001",
      email: "alex.rivera@company.com",
      emailVerified: true,
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  ).toString("base64url"),
  "sig",
].join(".")

function makeDoc(
  overrides: Partial<DocFixture> & Pick<DocFixture, "id" | "title">
): DocFixture {
  return {
    file_type: "pdf",
    page_count: 14,
    status: "ready",
    progress: null,
    error_reason: null,
    last_replacement_error: null,
    created_at: NOW,
    updated_at: NOW,
    ...overrides,
  }
}

const ALL_STATUS_DOCS: DocFixture[] = [
  makeDoc({
    id: "doc-ready",
    title: "Parental Leave Policy.pdf",
    file_type: "pdf",
    page_count: 14,
    status: "ready",
  }),
  makeDoc({
    id: "doc-replacing",
    title: "Employee Handbook.docx",
    file_type: "docx",
    page_count: null,
    status: "replacing",
  }),
  makeDoc({
    id: "doc-indexing",
    title: "Security Guidelines.md",
    file_type: "md",
    page_count: null,
    status: "indexing",
    progress: 65,
  }),
  makeDoc({
    id: "doc-queued",
    title: "Travel Notes.txt",
    file_type: "txt",
    page_count: null,
    status: "queued",
  }),
  makeDoc({
    id: "doc-quota",
    title: "Benefits 2027.pdf",
    file_type: "pdf",
    page_count: null,
    status: "waiting_for_quota",
  }),
  makeDoc({
    id: "doc-failed",
    title: "Scanned Form.pdf",
    file_type: "pdf",
    page_count: null,
    status: "failed",
    error_reason: "This PDF has no text; scanned PDFs aren't supported",
  }),
]

async function mockAuth(
  page: Page,
  {
    email = "alex.rivera@company.com",
    role = "admin" as "admin" | "member",
  } = {}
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
      body: JSON.stringify({ remaining: 30, limit: 30, resets_at: "00:00 PT" }),
    })
  )
  await page.route("**/conversations", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: "[]",
    })
  )
}

test("12. Documents — Admin Library (Light), all statuses, filter, Open file, and FR-17 toast", async ({
  page,
  context,
}) => {
  await mockAuth(page, { role: "admin" })
  await page.route("**/documents", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        documents: ALL_STATUS_DOCS,
        total: ALL_STATUS_DOCS.length,
        max_documents: 1000,
        active_indexing: true,
      }),
    })
  })
  await page.route("**/documents/doc-ready/file", (route) =>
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

  await page.goto("/documents")

  await expect(
    page.getByRole("heading", { name: "Documents", exact: true })
  ).toBeVisible()
  await expect(
    page.getByText(
      "Indexing pauses when no one has this page open; keep it open until all documents are ready."
    )
  ).toBeVisible()

  await expect(
    page.getByRole("button", { name: "Parental Leave Policy.pdf", exact: true })
  ).toBeVisible()
  await expect(page.getByText("14", { exact: true })).toBeVisible()
  await expect(
    page.getByText("Previous version remains searchable while replacing")
  ).toBeVisible()
  await expect(page.getByText("65%")).toBeVisible()
  await expect(page.getByText("Queued", { exact: true })).toBeVisible()
  await expect(
    page.getByText("Waiting for quota", { exact: true })
  ).toBeVisible()
  await expect(
    page.getByText("This PDF has no text; scanned PDFs aren't supported")
  ).toBeVisible()

  const [popup] = await Promise.all([
    page.waitForEvent("popup"),
    page
      .getByRole("button", { name: "Parental Leave Policy.pdf", exact: true })
      .click(),
  ])
  await expect(popup).toHaveURL("https://files.example.test/leave.pdf?sig=1")
  await popup.close()

  const filter = page.getByRole("searchbox", { name: "Filter documents" })
  await filter.fill("Handbook")
  await expect(page.getByText("Employee Handbook.docx")).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Parental Leave Policy.pdf", exact: true })
  ).toHaveCount(0)

  await filter.fill("no-such-file")
  await expect(
    page.getByText("No documents match “no-such-file”.")
  ).toBeVisible()
})

test("12a. Documents — Admin Library (Dark)", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await mockAuth(page, { role: "admin" })
  await page.route("**/documents", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        documents: [ALL_STATUS_DOCS[0]],
        total: 1,
        max_documents: 1000,
        active_indexing: false,
      }),
    })
  })

  await page.goto("/documents")
  await expect(page.locator("html")).toHaveClass(/\bdark\b/)
  await expect(
    page.getByRole("button", { name: "Parental Leave Policy.pdf", exact: true })
  ).toBeVisible()
})

test("13. Documents — Member Read-Only View and Empty State", async ({
  page,
}) => {
  await mockAuth(page, { email: "sarah.chen@company.com", role: "member" })
  await page.route("**/documents", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        documents: ALL_STATUS_DOCS.slice(0, 2),
        total: 2,
        max_documents: 1000,
        active_indexing: true,
      }),
    })
  })

  await page.goto("/documents")
  await expect(
    page.getByText("2 company documents in the library")
  ).toBeVisible()
  await expect(
    page.getByRole("searchbox", { name: "Search documents" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Upload documents" })
  ).toHaveCount(0)
  await expect(page.getByRole("button", { name: /^Actions for / })).toHaveCount(
    0
  )
  await expect(
    page.getByText(
      "Indexing pauses when no one has this page open; keep it open until all documents are ready."
    )
  ).toHaveCount(0)

  await page.unroute("**/documents")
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
  await page.reload()
  await expect(
    page.getByRole("heading", { name: "No documents yet" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Upload your first document" })
  ).toHaveCount(0)
})

test("15. Documents — Admin Empty State", async ({ page }) => {
  await mockAuth(page, { role: "admin" })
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

  await page.goto("/documents")
  await expect(
    page.getByRole("heading", {
      name: "No documents yet. Upload your first document.",
    })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Upload documents" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Upload your first document" })
  ).toBeVisible()
})

test("14/14a/14b. Upload Dialog — queue, client/server rejections, collapse/clear, and library full", async ({
  page,
}) => {
  await mockAuth(page, { role: "admin" })
  let docs: DocFixture[] = [ALL_STATUS_DOCS[0]]
  let maxDocs = 1000

  await page.route("**/documents", async (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    if (route.request().method() === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          documents: docs,
          total: docs.length,
          max_documents: maxDocs,
          active_indexing: docs.some((d) => d.status === "queued"),
        }),
      })
    }
    const body = route.request().postData() ?? ""
    if (body.includes("Parental Leave Policy.pdf")) {
      return route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({
          detail: "Already uploaded as Parental Leave Policy.pdf",
        }),
      })
    }
    const created = makeDoc({
      id: "doc-new",
      title: "policy.txt",
      file_type: "txt",
      page_count: null,
      status: "queued",
    })
    docs = [created, ...docs]
    return route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify(created),
    })
  })

  await page.goto("/documents")
  await page.getByRole("button", { name: "Upload documents" }).click()
  const dialog = page.getByRole("dialog", { name: "Upload documents" })
  await expect(dialog).toBeVisible()

  await dialog.locator('input[type="file"]').setInputFiles([
    {
      name: "malware.exe",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("exe"),
    },
    {
      name: "policy.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Company travel rules."),
    },
    {
      name: "Parental Leave Policy.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 duplicate"),
    },
  ])

  await expect(dialog.getByText("1 uploaded · 2 failed")).toBeVisible()
  await expect(dialog.getByText("Uploaded", { exact: true })).toBeVisible()
  await expect(
    dialog.getByText("Unsupported type · Use PDF, DOCX, TXT, or MD")
  ).toBeVisible()
  await expect(
    dialog.getByText("Already uploaded as Parental Leave Policy.pdf")
  ).toBeVisible()

  await dialog.getByRole("button", { name: "Collapse upload queue" }).click()
  await expect(
    dialog.getByText("Unsupported type · Use PDF, DOCX, TXT, or MD")
  ).toBeHidden()
  await dialog.getByRole("button", { name: "Expand upload queue" }).click()
  await expect(
    dialog.getByText("Unsupported type · Use PDF, DOCX, TXT, or MD")
  ).toBeVisible()

  await dialog.getByRole("button", { name: "Clear upload queue" }).click()
  await expect(
    dialog.getByText("Choose files to upload or drag them here")
  ).toBeVisible()

  maxDocs = docs.length
  await page.keyboard.press("Escape")
  await page.reload()
  await page.getByRole("button", { name: "Upload documents" }).click()
  const fullDialog = page.getByRole("dialog", { name: "Upload documents" })
  await fullDialog.locator('input[type="file"]').setInputFiles({
    name: "overflow.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Too many docs"),
  })
  await expect(
    fullDialog.getByText("The library is full (2 documents)")
  ).toBeVisible()
})

test("16a. Row menu state gating, Retry, Replace, and failed replacement toast", async ({
  page,
}) => {
  await mockAuth(page, { role: "admin" })
  let docs: DocFixture[] = [
    ALL_STATUS_DOCS[0], // ready
    ALL_STATUS_DOCS[1], // replacing
    ALL_STATUS_DOCS[5], // failed
  ]
  let failReplaceOnPoll = false

  await page.route("**/documents", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    if (failReplaceOnPoll) {
      failReplaceOnPoll = false
      docs = docs.map((d) =>
        d.id === "doc-ready"
          ? {
              ...d,
              status: "ready",
              last_replacement_error: {
                job_id: "job-rep-fail",
                reason: "This PDF has no text; scanned PDFs aren't supported",
                failed_at: NOW,
              },
            }
          : d
      )
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        documents: docs,
        total: docs.length,
        max_documents: 1000,
        active_indexing: docs.some(
          (d) =>
            d.status === "queued" ||
            d.status === "indexing" ||
            d.status === "replacing"
        ),
      }),
    })
  })

  await page.route("**/documents/doc-failed/retry", (route) => {
    docs = docs.map((d) =>
      d.id === "doc-failed" ? { ...d, status: "queued", error_reason: null } : d
    )
    return route.fulfill({
      status: 202,
      contentType: "application/json",
      body: JSON.stringify(docs.find((d) => d.id === "doc-failed")),
    })
  })

  await page.route("**/documents/doc-ready/replace", (route) => {
    docs = docs.map((d) =>
      d.id === "doc-ready" ? { ...d, status: "replacing" } : d
    )
    return route.fulfill({
      status: 202,
      contentType: "application/json",
      body: JSON.stringify(docs.find((d) => d.id === "doc-ready")),
    })
  })

  await page.goto("/documents")

  // Replacing row: Open enabled, Delete disabled, no Replace/Retry.
  await page
    .getByRole("button", { name: "Actions for Employee Handbook.docx" })
    .click()
  const replacingMenu = page.getByRole("menu")
  await expect(
    replacingMenu.getByRole("menuitem", { name: "Open" })
  ).toBeVisible()
  await expect(
    replacingMenu.getByRole("menuitem", { name: "Replace file" })
  ).toHaveCount(0)
  await expect(
    replacingMenu.getByRole("menuitem", { name: "Delete" })
  ).toBeDisabled()
  await page.keyboard.press("Escape")

  // Failed row: Retry and Delete enabled, then Retry updates row to Queued.
  await page
    .getByRole("button", { name: "Actions for Scanned Form.pdf" })
    .click()
  const failedMenu = page.getByRole("menu")
  await expect(failedMenu.getByRole("menuitem", { name: "Open" })).toHaveCount(
    0
  )
  await failedMenu.getByRole("menuitem", { name: "Retry" }).click()
  await expect(page.getByText("Queued", { exact: true })).toBeVisible()

  // Ready row -> Replace file -> Replacing… -> poll observes failure -> error toast.
  await page
    .getByRole("button", { name: "Actions for Parental Leave Policy.pdf" })
    .click()
  await page.getByRole("menuitem", { name: "Replace file" }).click()
  const replaceDialog = page.getByRole("dialog", {
    name: 'Replace "Parental Leave Policy.pdf"',
  })
  await expect(replaceDialog).toBeVisible()
  await replaceDialog.locator('input[type="file"]').setInputFiles({
    name: "broken.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 blank"),
  })
  await expect(replaceDialog).toHaveCount(0)
  await expect(
    page
      .locator("tr", { hasText: "Parental Leave Policy.pdf" })
      .getByText("Previous version remains searchable while replacing")
  ).toBeVisible()
  failReplaceOnPoll = true

  await expect(
    page.getByText(
      "Couldn't replace \"Parental Leave Policy.pdf\": This PDF has no text; scanned PDFs aren't supported"
    )
  ).toBeVisible({ timeout: 8000 })
})

test("16b. Delete Confirmation Dialog", async ({ page }) => {
  await mockAuth(page, { role: "admin" })
  let docs: DocFixture[] = [ALL_STATUS_DOCS[0]]
  let deletedCount = 0

  await page.route("**/documents", (route) => {
    if (route.request().resourceType() === "document") return route.continue()
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        documents: docs,
        total: docs.length,
        max_documents: 1000,
        active_indexing: false,
      }),
    })
  })
  await page.route("**/documents/doc-ready", (route) => {
    if (route.request().method() === "DELETE") {
      deletedCount += 1
      docs = []
      return route.fulfill({ status: 204, body: "" })
    }
    return route.continue()
  })

  await page.goto("/documents")
  await page
    .getByRole("button", { name: "Actions for Parental Leave Policy.pdf" })
    .click()
  await page.getByRole("menuitem", { name: "Delete" }).click()

  const confirm = page.getByRole("alertdialog")
  await expect(confirm).toBeVisible()
  await expect(
    confirm.getByRole("heading", {
      name: "Delete “Parental Leave Policy.pdf”?",
    })
  ).toBeVisible()
  await confirm.getByRole("button", { name: "Cancel" }).click()
  await expect(confirm).toHaveCount(0)
  expect(deletedCount).toBe(0)

  await page
    .getByRole("button", { name: "Actions for Parental Leave Policy.pdf" })
    .click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("button", { name: "Delete document" }).click()

  expect(deletedCount).toBe(1)
  await expect(
    page.getByRole("heading", {
      name: "No documents yet. Upload your first document.",
    })
  ).toBeVisible()
})
