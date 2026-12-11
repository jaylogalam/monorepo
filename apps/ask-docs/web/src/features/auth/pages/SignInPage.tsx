import { useState, type FormEvent } from "react"
import { useLocation, useSearchParams } from "react-router"

import { FieldGroup } from "@workspace/ui/components/field"
import { Separator } from "@workspace/ui/components/separator"

import { AuthHeading } from "../components/AuthHeading"
import { AuthLayout } from "../components/AuthLayout"
import { AuthSwitchLink } from "../components/AuthSwitchLink"
import { EmailField } from "../components/EmailField"
import { FormAlert } from "../components/FormAlert"
import { GoogleButton } from "../components/GoogleButton"
import { PasswordField } from "../components/PasswordField"
import { SubmitButton } from "../components/SubmitButton"
import { formErrors, passwordChanged } from "../copy"
import { useMockAuth } from "../hooks/useMockAuth"
import { authPaths } from "../paths"

export function SignInPage() {
  const auth = useMockAuth()
  const [params] = useSearchParams()
  const location = useLocation()
  const [email, setEmail] = useState(params.get("email") ?? "")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {}
  )
  const changed = location.state?.notice === "password-changed"

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = {
      email: email.includes("@") ? undefined : "Enter your email address",
      password: password ? undefined : "Enter your password",
    }
    setErrors(next)
    if (next.email || next.password) return
    auth.signIn(email, password)
  }

  const formError = auth.error && formErrors[auth.error]

  return (
    <AuthLayout title="Sign in">
      <AuthHeading title="Sign in">
        Welcome back. Sign in to ask your company's documents.
      </AuthHeading>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        {changed && !formError && (
          <FormAlert variant="notice">{passwordChanged}</FormAlert>
        )}
        {formError && <FormAlert variant="error">{formError}</FormAlert>}
        <FieldGroup>
          <EmailField value={email} onChange={setEmail} error={errors.email} />
          <PasswordField
            value={password}
            onChange={setPassword}
            error={errors.password}
            autoComplete="current-password"
          />
        </FieldGroup>
        <SubmitButton busy={auth.busy} busyLabel="Signing in…">
          Sign in
        </SubmitButton>
      </form>
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-sm text-muted-foreground">or</span>
        <Separator className="flex-1" />
      </div>
      <GoogleButton />
      <nav
        aria-label="Other ways in"
        className="flex flex-wrap justify-between gap-x-2"
      >
        <AuthSwitchLink to={authPaths.forgot}>Forgot password?</AuthSwitchLink>
        <AuthSwitchLink to={authPaths.signUp}>Create an account</AuthSwitchLink>
      </nav>
    </AuthLayout>
  )
}
