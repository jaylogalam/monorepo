import { useState, type FormEvent } from "react"

import { FieldGroup } from "@workspace/ui/components/field"

import { AuthHeading } from "../components/AuthHeading"
import { AuthLayout } from "../components/AuthLayout"
import { AuthSwitchLink } from "../components/AuthSwitchLink"
import { EmailField } from "../components/EmailField"
import { FormAlert } from "../components/FormAlert"
import { PasswordField } from "../components/PasswordField"
import { SubmitButton } from "../components/SubmitButton"
import { formErrors, passwordRule } from "../copy"
import { useMockAuth } from "../hooks/useMockAuth"
import { authPaths } from "../paths"

export function SignUpPage() {
  const auth = useMockAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {}
  )

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = {
      email: email.includes("@") ? undefined : "Enter your email address",
      password: password.length >= 8 ? undefined : passwordRule,
    }
    setErrors(next)
    if (next.email || next.password) return
    auth.signUp(email, password)
  }

  const formError = auth.error && formErrors[auth.error]
  const taken = auth.error === "email-taken"

  return (
    <AuthLayout title="Create an account">
      <AuthHeading title="Create an account">
        Use the email an admin added to the allowlist.
      </AuthHeading>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        {formError && <FormAlert variant="error">{formError}</FormAlert>}
        <FieldGroup>
          <EmailField
            value={email}
            onChange={setEmail}
            error={
              taken ? "An account with this email already exists" : errors.email
            }
          />
          <PasswordField
            value={password}
            onChange={setPassword}
            error={errors.password}
            autoComplete="new-password"
            showRule
          />
        </FieldGroup>
        <SubmitButton busy={auth.busy} busyLabel="Creating account…">
          Sign up
        </SubmitButton>
      </form>
      <AuthSwitchLink to={authPaths.signIn}>
        Already have an account? Sign in
      </AuthSwitchLink>
    </AuthLayout>
  )
}
