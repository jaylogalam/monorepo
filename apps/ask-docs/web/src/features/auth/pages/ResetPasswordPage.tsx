import { useEffect, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { Link, Navigate, useLocation, useNavigate } from "react-router"
import { zodResolver } from "@hookform/resolvers/zod"
import { LockIcon } from "lucide-react"
import { toast } from "sonner"

import { PageHeading } from "@/components/PageHeading"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  resetPasswordWithCode,
  sendPasswordResetCode,
} from "@/features/auth/api/auth-actions"
import {
  clearPendingEmail,
  readPendingEmail,
} from "@/features/auth/api/pending-email"
import {
  resetPasswordSchema,
  type ResetPasswordValues,
} from "@/features/auth/api/schemas"
import { AuthLayout } from "@/features/auth/components/AuthLayout"
import { OtpCodeField } from "@/features/auth/components/OtpCodeField"
import { PasswordField } from "@/features/auth/components/PasswordField"
import { ResendCodeButton } from "@/features/auth/components/ResendCodeButton"

type ResetLocationState = {
  email?: string
  codeSent?: boolean
} | null

export function ResetPasswordPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const locationState = location.state as ResetLocationState
  const email = readPendingEmail(location.state)

  const [codeInvalid, setCodeInvalid] = useState(false)
  const [locked, setLocked] = useState(false)

  const {
    control,
    register,
    handleSubmit,
    setValue,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { code: "", password: "" },
  })

  useEffect(() => {
    document.title = "Reset password — AskDocs"
  }, [])

  useEffect(() => {
    if (!email || !locationState?.codeSent) return
    toast.info(`A code was sent to ${email}. It expires in 5 minutes.`, {
      id: "reset-code-sent",
    })
    void navigate("/reset", { replace: true, state: { email } })
  }, [email, locationState?.codeSent, navigate])

  if (!email) {
    return <Navigate to="/forgot" replace />
  }

  const targetEmail = email

  async function onSubmit(values: ResetPasswordValues) {
    if (locked) return
    setCodeInvalid(false)

    const result = await resetPasswordWithCode(
      targetEmail,
      values.code,
      values.password
    )
    if (result.ok) {
      clearPendingEmail()
      void navigate("/sign-in", {
        replace: true,
        state: { email: targetEmail, passwordChanged: true },
      })
      return
    }

    if (result.error.kind === "locked") {
      setLocked(true)
      setCodeInvalid(true)
      toast.error(result.error.message, {
        id: "reset-error",
        icon: <LockIcon className="size-4" aria-hidden="true" />,
      })
      return
    }

    if (result.error.kind === "warning") {
      setCodeInvalid(true)
      toast.warning(result.error.message, { id: "reset-error" })
      return
    }

    if (
      result.error.code === "PASSWORD_TOO_SHORT" ||
      result.error.code === "INVALID_PASSWORD"
    ) {
      setError("password", { message: result.error.message })
    } else {
      setCodeInvalid(true)
    }
    toast.error(result.error.message, { id: "reset-error" })
  }

  async function handleResend(): Promise<boolean> {
    const result = await sendPasswordResetCode(targetEmail)
    if (result.ok) {
      setLocked(false)
      setCodeInvalid(false)
      setValue("code", "")
      clearErrors("code")
      toast.info(
        `A code was sent to ${targetEmail}. It expires in 5 minutes.`,
        {
          id: "reset-code-sent",
        }
      )
      return true
    }
    toast.error(result.error.message, { id: "reset-resend-error" })
    return false
  }

  return (
    <AuthLayout description="Enter the 6-digit code from your email and choose a new password.">
      <PageHeading title="Reset password" />

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Controller
          control={control}
          name="code"
          render={({ field, fieldState }) => (
            <OtpCodeField
              id="reset-code"
              label="6-digit code"
              value={field.value}
              onChange={(next) => {
                field.onChange(next)
                setCodeInvalid(false)
              }}
              disabled={isSubmitting || locked}
              invalid={codeInvalid || locked}
              error={fieldState.error?.message}
            />
          )}
        />

        <PasswordField
          id="reset-password"
          label="New password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          helperText="At least 8 characters"
          disabled={isSubmitting}
          error={errors.password?.message}
          {...register("password")}
        />

        <Button
          type="submit"
          disabled={isSubmitting || locked}
          className="mt-2 h-10 w-full"
        >
          {isSubmitting ? (
            <>
              <Spinner />
              <span>Changing password…</span>
            </>
          ) : (
            "Change password"
          )}
        </Button>
      </form>

      <div className="flex items-center justify-between gap-4 pt-1">
        <ResendCodeButton onResend={handleResend} disabled={isSubmitting} />
        <Link
          to="/sign-in"
          className="text-sm font-medium text-primary hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    </AuthLayout>
  )
}
