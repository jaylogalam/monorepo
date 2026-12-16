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
  resendVerificationCode,
  verifyEmailCode,
} from "@/features/auth/api/auth-actions"
import {
  clearPendingEmail,
  readPendingEmail,
} from "@/features/auth/api/pending-email"
import {
  verifyEmailSchema,
  type VerifyEmailValues,
} from "@/features/auth/api/schemas"
import { AuthLayout } from "@/features/auth/components/AuthLayout"
import { OtpCodeField } from "@/features/auth/components/OtpCodeField"
import { ResendCodeButton } from "@/features/auth/components/ResendCodeButton"

type VerifyLocationState = {
  email?: string
  codeSent?: boolean
} | null

export function VerifyEmailPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const locationState = location.state as VerifyLocationState
  const email = readPendingEmail(location.state)

  const [codeInvalid, setCodeInvalid] = useState(false)
  const [locked, setLocked] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [lastSubmittedCode, setLastSubmittedCode] = useState("")

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<VerifyEmailValues>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { code: "" },
  })

  useEffect(() => {
    document.title = "Verify email — AskDocs"
  }, [])

  useEffect(() => {
    if (!email || !locationState?.codeSent) return
    toast.info(`A verification code was sent to ${email}.`, {
      id: "verify-code-sent",
    })
    void navigate("/verify", { replace: true, state: { email } })
  }, [email, locationState?.codeSent, navigate])

  if (!email) {
    return <Navigate to="/sign-up" replace />
  }

  const targetEmail = email
  const busy = isSubmitting || verifying

  async function submitCode(otp: string) {
    if (busy || locked) return
    setLastSubmittedCode(otp)
    setVerifying(true)
    try {
      const result = await verifyEmailCode(targetEmail, otp)
      if (result.ok) {
        clearPendingEmail()
        void navigate("/", { replace: true })
        return
      }

      if (result.error.kind === "locked") {
        setLocked(true)
        setCodeInvalid(true)
        toast.error(result.error.message, {
          id: "verify-error",
          icon: <LockIcon className="size-4" aria-hidden="true" />,
        })
        return
      }

      setCodeInvalid(true)
      if (result.error.kind === "warning") {
        toast.warning(result.error.message, { id: "verify-error" })
      } else {
        toast.error(result.error.message, { id: "verify-error" })
      }
    } finally {
      setVerifying(false)
    }
  }

  async function handleResend(): Promise<boolean> {
    const result = await resendVerificationCode(targetEmail)
    if (result.ok) {
      setLocked(false)
      setCodeInvalid(false)
      setLastSubmittedCode("")
      reset({ code: "" })
      toast.info(`A new code was sent to ${targetEmail}.`, {
        id: "verify-resent",
      })
      return true
    }
    toast.error(result.error.message, { id: "verify-resend-error" })
    return false
  }

  return (
    <AuthLayout description="One quick verification step before you open the company library.">
      <PageHeading title="Check your email" autoFocus={false}>
        We sent a 6-digit verification code to{" "}
        <span className="font-medium text-foreground">{targetEmail}</span>.
      </PageHeading>

      <form
        onSubmit={handleSubmit((values) => submitCode(values.code))}
        className="flex flex-col gap-5"
      >
        <Controller
          control={control}
          name="code"
          render={({ field, fieldState }) => (
            <OtpCodeField
              id="verify-code"
              label="Verification code"
              value={field.value}
              onChange={(next) => {
                field.onChange(next)
                setCodeInvalid(false)
                if (next.length < 6) {
                  setLastSubmittedCode("")
                }
              }}
              onComplete={(otp) => {
                field.onChange(otp)
                if (
                  !busy &&
                  !locked &&
                  otp !== lastSubmittedCode &&
                  /^\d{6}$/.test(otp)
                ) {
                  void submitCode(otp)
                }
              }}
              disabled={busy || locked}
              invalid={codeInvalid || locked}
              error={fieldState.error?.message}
              autoFocus
            />
          )}
        />

        <Button
          type="submit"
          disabled={busy || locked}
          className="h-10 w-full"
        >
          {busy ? (
            <>
              <Spinner />
              <span>Verifying…</span>
            </>
          ) : (
            "Verify"
          )}
        </Button>
      </form>

      <div className="flex items-center justify-between gap-4 pt-1">
        <ResendCodeButton onResend={handleResend} disabled={busy} />
        <Link
          to="/sign-up"
          onClick={clearPendingEmail}
          className="text-sm font-medium text-primary hover:underline"
        >
          Use a different email
        </Link>
      </div>
    </AuthLayout>
  )
}
