import { useState, type FormEvent } from "react"

import { FieldGroup } from "@workspace/ui/components/field"

import { AuthHeading } from "../components/AuthHeading"
import { AuthLayout } from "../components/AuthLayout"
import { AuthSwitchLink } from "../components/AuthSwitchLink"
import { EmailField } from "../components/EmailField"
import { FormAlert } from "../components/FormAlert"
import { SubmitButton } from "../components/SubmitButton"
import { formErrors } from "../copy"
import { useMockAuth } from "../hooks/useMockAuth"
import { authPaths } from "../paths"

export function ForgotPasswordPage() {
  const auth = useMockAuth()
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string>()

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = email.includes("@") ? undefined : "Enter your email address"
    setError(next)
    if (!next) auth.sendResetCode(email)
  }

  const formError = auth.error && formErrors[auth.error]

  return (
    <AuthLayout title="Forgot password">
      <AuthHeading title="Forgot your password?">
        Enter your email and we'll send a code to set a new one.
      </AuthHeading>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        {formError && <FormAlert variant="error">{formError}</FormAlert>}
        <FieldGroup>
          <EmailField value={email} onChange={setEmail} error={error} />
        </FieldGroup>
        <SubmitButton busy={auth.busy} busyLabel="Sending code…">
          Send code
        </SubmitButton>
      </form>
      <AuthSwitchLink to={authPaths.signIn}>Back to sign in</AuthSwitchLink>
    </AuthLayout>
  )
}
