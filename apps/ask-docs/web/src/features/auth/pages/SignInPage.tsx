import { useState, type FormEvent } from "react"
import { useLocation, useSearchParams } from "react-router"

import { FieldGroup } from "@/components/ui/field"

import { Divider } from "@/components/Divider"
import { PageHeading } from "@/components/PageHeading"

import { AuthLayout } from "../components/AuthLayout"
import { AuthPrompt, AuthSwitchLink } from "../components/AuthSwitchLink"
import { EmailField } from "../components/EmailField"
import { FormAlert, Toasts } from "../components/FormAlert"
import { GoogleButton } from "../components/GoogleButton"
import { PasswordField } from "../components/PasswordField"
import { SubmitButton } from "../components/SubmitButton"
import { describeAuthError, useFinishSignIn, useSignIn } from "../hooks"

export function SignInPage() {
  const signIn = useSignIn()
  const finishSignIn = useFinishSignIn()
  const [params] = useSearchParams()
  const location = useLocation()
  const [email, setEmail] = useState(params.get("email") ?? "")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {}
  )
  const notice = location.state?.notice
  const success =
    notice === "password-changed"
      ? "Password changed. Sign in with your new password."
      : notice === "email-verified"
        ? "Email verified. Sign in to continue."
        : null

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = {
      email: email.includes("@") ? undefined : "Enter your email address",
      password: password ? undefined : "Enter your password",
    }
    setErrors(next)
    if (next.email || next.password) return
    signIn.mutate(
      { email, password },
      { onSuccess: (outcome) => finishSignIn(email, outcome) }
    )
  }

  const { formError } = describeAuthError(signIn.error)

  return (
    <AuthLayout
      title="Sign in"
      description="Search company policies, handbooks, and technical manuals in one place, with every answer grounded in cited passages."
    >
      <PageHeading title="Sign in">
        Enter your work email and password to continue.
      </PageHeading>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Toasts>
          {success && !formError && (
            <FormAlert variant="success">{success}</FormAlert>
          )}
          {formError && <FormAlert variant="error">{formError}</FormAlert>}
        </Toasts>
        <FieldGroup>
          <EmailField value={email} onChange={setEmail} error={errors.email} />
          <PasswordField
            value={password}
            onChange={setPassword}
            error={errors.password}
            autoComplete="current-password"
            labelAside={
              <AuthSwitchLink to="/forgot">Forgot password?</AuthSwitchLink>
            }
          />
        </FieldGroup>
        <SubmitButton busy={signIn.isPending} busyLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>
      <Divider />
      <GoogleButton />
      <AuthPrompt prompt="New to AskDocs?" to="/sign-up">
        Create account
      </AuthPrompt>
    </AuthLayout>
  )
}
