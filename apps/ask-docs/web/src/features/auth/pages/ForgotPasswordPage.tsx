import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router"

import { FieldGroup } from "@/components/ui/field"

import { PageHeading } from "@/components/PageHeading"

import { AuthLayout } from "../components/AuthLayout"
import { AuthPrompt } from "../components/AuthSwitchLink"
import { EmailField } from "../components/EmailField"
import { FormAlert, Toasts } from "../components/FormAlert"
import { SubmitButton } from "../components/SubmitButton"
import { describeAuthError, useSendCode } from "../hooks"

export function ForgotPasswordPage() {
  const sendCode = useSendCode()
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string>()

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = email.includes("@") ? undefined : "Enter your email address"
    setError(next)
    if (!next)
      sendCode.mutate(
        { email, purpose: "forget-password" },
        {
          onSuccess: () =>
            navigate(`/reset?email=${encodeURIComponent(email)}`),
        }
      )
  }

  const { formError } = describeAuthError(sendCode.error)

  return (
    <AuthLayout
      title="Forgot password"
      description="We'll send a 6-digit reset code to your work email so you can choose a new password."
    >
      <PageHeading title="Forgot password?">
        Enter your work email and we'll send you a reset code.
      </PageHeading>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Toasts>
          {formError && <FormAlert variant="error">{formError}</FormAlert>}
        </Toasts>
        <FieldGroup>
          <EmailField value={email} onChange={setEmail} error={error} />
        </FieldGroup>
        <SubmitButton busy={sendCode.isPending} busyLabel="Sending code…">
          Send code
        </SubmitButton>
      </form>
      <AuthPrompt prompt="Remembered your password?" to="/sign-in">
        Back to sign in
      </AuthPrompt>
    </AuthLayout>
  )
}
