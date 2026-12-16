import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"

import { FieldGroup } from "@/components/ui/field"

import { Divider } from "@/components/Divider"
import { PageHeading } from "@/components/PageHeading"

import { AuthLayout } from "../components/AuthLayout"
import { AuthPrompt } from "../components/AuthSwitchLink"
import { EmailField } from "../components/EmailField"
import { FormAlert, Toasts } from "../components/FormAlert"
import { GoogleButton } from "../components/GoogleButton"
import { PasswordField } from "../components/PasswordField"
import { SubmitButton } from "../components/SubmitButton"
import { describeAuthError, useSignUp } from "../hooks"

export function SignUpPage() {
  const signUp = useSignUp()
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {}
  )

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = {
      email: email.includes("@") ? undefined : "Enter your email address",
      password: password.length >= 8 ? undefined : "At least 8 characters",
    }
    setErrors(next)
    if (next.email || next.password) return
    signUp.mutate(
      { name: "", email, password },
      {
        onSuccess: () => navigate(`/verify?email=${encodeURIComponent(email)}`),
      }
    )
  }

  const { error, formError } = describeAuthError(signUp.error)
  const taken = error === "email-taken"

  return (
    <AuthLayout
      title="Create account"
      description="Create your account using your allowlisted company email to search handbooks, policies, and guides."
    >
      <PageHeading title="Create account">
        Sign up with your work email address.
      </PageHeading>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Toasts>
          {formError && <FormAlert variant="error">{formError}</FormAlert>}
        </Toasts>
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
        <SubmitButton busy={signUp.isPending} busyLabel="Creating account…">
          Create account
        </SubmitButton>
      </form>
      <Divider />
      <GoogleButton />
      <AuthPrompt prompt="Already have an account?" to="/sign-in">
        Sign in
      </AuthPrompt>
    </AuthLayout>
  )
}
