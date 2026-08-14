import { Request, Response, NextFunction } from "express"
import { ZodType, treeifyError } from "zod"

// Extend Express Request type to include our validated data
declare global {
  namespace Express {
    interface Request {
      validatedData?: any // We'll override this in specific route handlers
    }
  }
}

// Generic middleware factory
export const validateDto = <T>(schema: ZodType<T>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body)

    if (!result.success) {
      console.error(
        "[validateDto] Validation failed for body:",
        JSON.stringify(req.body, null, 2)
      )
      console.error(
        "[validateDto] Errors:",
        JSON.stringify(treeifyError(result.error), null, 2)
      )
      return res.status(400).json({
        status: "error",
        message: "Validation failed",
        errors: treeifyError(result.error),
      })
    }

    // Attach the validated, type-safe object to the request
    req.validatedData = result.data
    next()
  }
}
