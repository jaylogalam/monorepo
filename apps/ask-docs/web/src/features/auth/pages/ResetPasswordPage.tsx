import { useState, type FormEvent } from "react"
import { Navigate, useSearchParams } from "react-router"

import { FieldGroup } from "@workspace/ui/components/field"

import { AuthHeading } from "../components/AuthHeading"
import { AuthLayout } from "../components/AuthLayout"
import { AuthSwitchLink } from "../components/AuthSwitchLink"
import { CodeField } from "../components/CodeField"
import { FormAlert } from "../components/FormAlert"
import { PasswordField } from "../components/PasswordField"
import { ResendCodeButton } from "../components/ResendCodeButton"
import { SubmitButton } from "../components/SubmitButton"
import { codeErrors, formErrors, passwordRule } from "../copy"
import { useMockAuth } from "../hooks/useMockAuth"
import { authPaths } from "../paths"

export function ResetPasswordPage() {
  const email = useSearchParams()[0].get("email")
  const auth = useMockAuth()
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ code?: string; password?: string }>({})

  if (!email) return <Navigate to={authPaths.forgot} replace />

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = {
      code: code.length === 6 ? undefined : "Enter all 6 digits",
      password: password.length >= 8 ? undefined : passwordRule,
    }
    setErrors(next)
    if (next.code || next.password) return
    auth.resetPassword(email!, code, password)
  }

  const locked = auth.error === "too-many-tries"
  const codeError = (auth.error && codeErrors[auth.error]) || errors.code
  const formError = auth.error && formErrors[auth.error]

  return (
    <AuthLayout title="Reset password">
      <AuthHeading title="Set a new password" />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <FormAlert variant="notice">
          A code was sent to <strong>{email}</strong>. Enter it below to set a
          new password. It expires in 5 minutes.
        </FormAlert>
        {formError && <FormAlert variant="error">{formError}</FormAlert>}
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
          busy={auth.busy}
          busyLabel="Changing password…"
          disabled={locked}
        >
          Change password
        </SubmitButton>
        <ResendCodeButton onResend={() => auth.resendCode(email)} />
      </form>
      <AuthSwitchLink to={authPaths.signIn}>Back to sign in</AuthSwitchLink>
    </AuthLayout>
  )
}
