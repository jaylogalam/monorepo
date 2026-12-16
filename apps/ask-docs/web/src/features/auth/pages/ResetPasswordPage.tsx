import { useState, type FormEvent } from "react"
import { Navigate, useNavigate, useSearchParams } from "react-router"

import { FieldGroup } from "@/components/ui/field"

import { PageHeading } from "@/components/PageHeading"

import { AuthLayout } from "../components/AuthLayout"
import { AuthSwitchLink } from "../components/AuthSwitchLink"
import { CodeField } from "../components/CodeField"
import { FormAlert, Toasts } from "../components/FormAlert"
import { PasswordField } from "../components/PasswordField"
import { ResendCodeButton } from "../components/ResendCodeButton"
import { SubmitButton } from "../components/SubmitButton"
import { describeAuthError, useResetPassword, useSendCode } from "../hooks"

export function ResetPasswordPage() {
  const email = useSearchParams()[0].get("email")
  const resetPassword = useResetPassword()
  const sendCode = useSendCode()
  const navigate = useNavigate()
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ code?: string; password?: string }>({})

  if (!email) return <Navigate to="/forgot" replace />

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = {
      code: code.length === 6 ? undefined : "Enter all 6 digits",
      password: password.length >= 8 ? undefined : "At least 8 characters",
    }
    setErrors(next)
    if (next.code || next.password) return
    sendCode.reset()
    resetPassword.mutate(
      { email: email!, code, password },
      {
        onSuccess: () =>
          navigate(`/sign-in?email=${encodeURIComponent(email!)}`, {
            state: { notice: "password-changed" },
          }),
      }
    )
  }

  async function resend(): Promise<boolean> {
    resetPassword.reset()
    try {
      await sendCode.mutateAsync({ email: email!, purpose: "forget-password" })
      return true
    } catch {
      return false
    }
  }

  const auth = describeAuthError(resetPassword.error ?? sendCode.error)
  const locked = auth.error === "too-many-tries"
  const codeError = auth.codeError || errors.code
  const formError = auth.formError

  return (
    <AuthLayout
      title="Reset password"
      description="Enter the 6-digit code from your email and choose a new password."
    >
      <PageHeading title="Reset password" />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Toasts>
          <FormAlert variant="notice">
            A code was sent to {email}. It expires in 5 minutes.
          </FormAlert>
          {formError && <FormAlert variant="error">{formError}</FormAlert>}
        </Toasts>
        <FieldGroup>
          <CodeField
            value={code}
            onChange={setCode}
            error={codeError}
            disabled={locked}
          />
          <PasswordField
            value={password}
            onChange={setPassword}
            error={errors.password}
            label="New password"
            autoComplete="new-password"
            showRule
          />
        </FieldGroup>
        <SubmitButton
          busy={resetPassword.isPending}
          busyLabel="Changing password…"
          disabled={locked}
        >
          Change password
        </SubmitButton>
      </form>
      <div className="flex items-center justify-between pt-1">
        <ResendCodeButton onResend={resend} />
        <AuthSwitchLink to="/sign-in">Back to sign in</AuthSwitchLink>
      </div>
    </AuthLayout>
  )
}
