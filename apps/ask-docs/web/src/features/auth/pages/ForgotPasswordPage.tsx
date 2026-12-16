import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { PageHeading } from "@/components/PageHeading"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { sendPasswordResetCode } from "@/features/auth/api/auth-actions"
import { savePendingEmail } from "@/features/auth/api/pending-email"
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from "@/features/auth/api/schemas"
import { AuthLayout } from "@/features/auth/components/AuthLayout"

export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  })

  useEffect(() => {
    document.title = "Forgot password — AskDocs"
  }, [])

  async function onSubmit(values: ForgotPasswordValues) {
    const result = await sendPasswordResetCode(values.email)
    if (result.ok) {
      savePendingEmail(values.email)
      void navigate("/reset", {
        state: { email: values.email, codeSent: true },
      })
      return
    }
    toast.error(result.error.message, { id: "forgot-error" })
  }

  return (
    <AuthLayout description="We'll send a 6-digit reset code to your work email so you can choose a new password.">
      <PageHeading title="Forgot password?">
        Enter your work email and we&apos;ll send you a reset code.
      </PageHeading>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Field
          data-invalid={Boolean(errors.email) || undefined}
          className="gap-1.5"
        >
          <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.email) || undefined}
            {...register("email")}
          />
          {errors.email && <FieldError>{errors.email.message}</FieldError>}
        </Field>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-10 w-full"
        >
          {isSubmitting ? (
            <>
              <Spinner />
              <span>Sending code…</span>
            </>
          ) : (
            "Send code"
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Remembered your password?{" "}
        <Link
          to="/sign-in"
          className="font-medium text-primary hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
