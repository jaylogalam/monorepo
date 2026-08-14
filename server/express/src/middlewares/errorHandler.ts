import type { Request, Response, NextFunction } from "express"

// Add codes here as you encounter libraries that use them (Prisma, etc.)
const STATUS_BY_CODE: Record<string, number> = {
  P2000: 400, // value too long
  P2002: 409, // unique constraint violation
  P2003: 400, // foreign key constraint violation
  P2025: 404, // record not found
}

interface ErrorLike {
  status?: number
  statusCode?: number
  code?: string
  message?: string
  details?: unknown
  issues?: unknown
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const endpoint = `${req.method} ${req.path}`
  const e = (typeof err === "object" && err !== null ? err : {}) as ErrorLike

  const status =
    e.status ??
    e.statusCode ??
    (e.code ? STATUS_BY_CODE[e.code] : undefined) ??
    500
  const message = e.message ?? "Internal server error"
  const details = e.details ?? e.issues

  console.error(`[ErrorHandler] ${endpoint} — ${status}: ${message}`, err)
  res
    .status(status)
    .json(details ? { error: message, details } : { error: message })
}
