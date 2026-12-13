import { useState, type FormEvent } from "react"
import { Navigate, useLocation, useSearchParams } from "react-router"

import { FieldGroup } from "@/components/ui/field"

import { PageHeading } from "@/components/PageHeading"

import { AuthLayout } from "../components/AuthLayout"
import { AuthSwitchLink } from "../components/AuthSwitchLink"
import { CodeField } from "../components/CodeField"
import { FormAlert, Toasts } from "../components/FormAlert"
import { ResendCodeButton } from "../components/ResendCodeButton"
import { SubmitButton } from "../components/SubmitButton"
import { useVerifyEmail } from "../hooks"

export function VerifyEmailPage() {
  const email = useSearchParams()[0].get("email")
  const location = useLocation()
  const auth = useVerifyEmail()
  const [code, setCode] = useState("")
  const [missing, setMissing] = useState<string>()

  if (!email) return <Navigate to="/sign-in" replace />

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
  const codeError = auth.codeError || missing
  const formError = auth.formError

  return (
    <AuthLayout
      title="Check your email"
      description="One quick verification step before you open the company library."
    >
      <PageHeading title="Check your email">
        We sent a 6-digit verification code to{" "}
        <span className="font-medium text-foreground">{email}</span>.
      </PageHeading>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <Toasts>
          {location.state?.notice === "unverified" && (
            <FormAlert variant="notice">
              This account isn't verified yet. We sent a new code.
            </FormAlert>
          )}
          {formError && <FormAlert variant="error">{formError}</FormAlert>}
        </Toasts>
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
      </form>
      <div className="flex items-center justify-between pt-1">
        <ResendCodeButton onResend={() => auth.resendCode(email)} />
        <AuthSwitchLink to="/sign-in">Use a different email</AuthSwitchLink>
      </div>
    </AuthLayout>
  )
}
