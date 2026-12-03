# Introduction

Knowledge Search is a web app for keeping a personal library of documents and finding things in it. You upload your PDFs, then browse them, search them by meaning, and ask questions in plain language. Answers come with citations that point back to the source document and page.

The app grows in steps: it starts with uploading and managing PDFs, then adds search, question answering, more file types, and accounts. See [Features](features.md) for the full list and [Scope](#scope) for current limits.

# Scope

## Users

One user, a personal tool.

- No accounts or login. How the app is protected from public access without login is not decided yet.
- Every document belongs to that one user.
- Accounts come later: see [Authentication and per-user libraries](features.md#7-authentication-and-per-user-libraries).

## File types

PDF only.

- Only PDFs can be uploaded. Other files are rejected in the browser and by the backend.
- Other file types come later: see [File types other than PDF](features.md#5-file-types-other-than-pdf).

## Limits

Limits on file size.

- 20 MB per file, checked in the browser and by the backend.
- No limit on the number of documents or total library size. Storage use and cost grow with the library; whether to add a limit is not decided yet.
