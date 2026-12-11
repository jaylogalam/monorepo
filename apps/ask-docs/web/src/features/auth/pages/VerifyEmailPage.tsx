import { useState, type FormEvent } from "react"
import { Navigate, useLocation, useSearchParams } from "react-router"

import { FieldGroup } from "@workspace/ui/components/field"

import { AuthHeading } from "../components/AuthHeading"
import { AuthLayout } from "../components/AuthLayout"
import { AuthSwitchLink } from "../components/AuthSwitchLink"
import { CodeField } from "../components/CodeField"
import { FormAlert } from "../components/FormAlert"
import { ResendCodeButton } from "../components/ResendCodeButton"
import { SubmitButton } from "../components/SubmitButton"
import { codeErrors, formErrors } from "../copy"
import { useMockAuth } from "../hooks/useMockAuth"
import { authPaths } from "../paths"

export function VerifyEmailPage() {
  const email = useSearchParams()[0].get("email")
  const location = useLocation()
  const auth = useMockAuth()
  const [code, setCode] = useState("")
  const [missing, setMissing] = useState<string>()

  if (!email) return <Navigate to={authPaths.signIn} replace />

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (code.length < 6) {
      setMissing("Enter all 6 digits")
      return
    }
    setMissing(undefined)
    auth.verify(email!, code)
  }

  const locked = auth.error === "too-many-tries"
  const codeError = (auth.error && codeErrors[auth.error]) || missing
  const formError = auth.error && formErrors[auth.error]

  return (
    <AuthLayout title="Check your email">
      <AuthHeading title="Check your email">
        We sent a 6-digit code to <strong>{email}</strong>.
      </AuthHeading>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        {location.state?.notice === "unverified" && (
          <FormAlert variant="notice">
            This account isn't verified yet. We sent a new code.
          </FormAlert>
        )}
        {formError && <FormAlert variant="error">{formError}</FormAlert>}
        <FieldGroup>
          <CodeField
            value={code}
            onChange={setCode}
            error={codeError}
            disabled={locked}
          />
        </FieldGroup>
        <SubmitButton busy={auth.busy} busyLabel="Verifying…" disabled={locked}>
          Verify
        </SubmitButton>
        <ResendCodeButton onResend={() => auth.resendCode(email)} />
      </form>
      <AuthSwitchLink to={authPaths.signIn}>Back to sign in</AuthSwitchLink>
    </AuthLayout>
  )
}
