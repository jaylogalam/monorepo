import { useEffect, useRef, useState, type FormEvent } from "react"
import { Navigate, useNavigate } from "react-router"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"

import { authClient } from "@/lib/auth"

type Step = "sign-in" | "sign-up" | "verify"

export function SignInPage() {
  const navigate = useNavigate()
  const { data: session } = authClient.useSession()
  const [step, setStep] = useState<Step>("sign-in")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    document.title = "Sign in – AskDocs"
  }, [])

  useEffect(() => {
    formRef.current?.querySelector("input")?.focus()
  }, [step])

  if (session) return <Navigate to="/" replace />

  async function signIn() {
    // Neon Auth throws on a failed sign-in instead of returning `error`, and
    // reports an unverified email as code `email_not_confirmed` (status 422).
    const error = await authClient.signIn
      .email({ email, password })
      .then((result) => result.error)
      .catch((e: { code?: string }) => e)
    if (!error) return navigate("/", { replace: true })
    if (error.code === "email_not_confirmed") {
      // Unverified email: Neon Auth has sent a new code.
      setStep("verify")
      return
    }
    setError("Wrong email or password")
  }

  async function signUp() {
    const { error } = await authClient.signUp.email({
      email,
      password,
      name: email.split("@")[0] ?? email,
    })
    if (error) return setError(error.message ?? "Could not create the account")
    setStep("verify")
  }

  async function verify() {
    const error = await authClient.emailOtp
      .verifyEmail({ email, otp: code.trim() })
      .then((result) => result.error)
      .catch((e: unknown) => e)
    if (error) return setError("That code is wrong or has expired")
    await signIn()
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (step === "sign-in") await signIn()
      else if (step === "sign-up") await signUp()
      else await verify()
    } finally {
      setBusy(false)
    }
  }

  const title =
    step === "sign-in"
      ? "Sign in"
      : step === "sign-up"
        ? "Create an account"
        : "Check your email"

  const submitLabel =
    step === "sign-in"
      ? busy
        ? "Signing in…"
        : "Sign in"
      : step === "sign-up"
        ? busy
          ? "Creating account…"
          : "Sign up"
        : busy
          ? "Verifying…"
          : "Verify"
  const invalid = error !== null

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>{title}</h1>
          </CardTitle>
          <CardDescription>
            {step === "verify"
              ? `Enter the code we sent to ${email}.`
              : "AskDocs"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form ref={formRef} onSubmit={onSubmit}>
            <div className="flex flex-col gap-4">
              {error && (
                <Alert id="form-error" variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {step === "verify" ? (
                <div
                  className="flex flex-col gap-2"
                  data-invalid={invalid || undefined}
                >
                  <Label htmlFor="code">Verification code</Label>
                  <Input
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? "form-error" : undefined}
                    required
                  />
                </div>
              ) : (
                <>
                  <div
                    className="flex flex-col gap-2"
                    data-invalid={invalid || undefined}
                  >
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={invalid || undefined}
                      aria-describedby={invalid ? "form-error" : undefined}
                      required
                    />
                  </div>
                  <div
                    className="flex flex-col gap-2"
                    data-invalid={invalid || undefined}
                  >
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      autoComplete={
                        step === "sign-up" ? "new-password" : "current-password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-invalid={invalid || undefined}
                      aria-describedby={invalid ? "form-error" : undefined}
                      required
                    />
                  </div>
                </>
              )}
              <Button type="submit" disabled={busy} aria-busy={busy}>
                {submitLabel}
              </Button>
              {step !== "verify" && (
                <Button
                  type="button"
                  variant="link"
                  className="min-h-11 sm:min-h-0"
                  onClick={() => {
                    setError(null)
                    setStep(step === "sign-in" ? "sign-up" : "sign-in")
                  }}
                >
                  {step === "sign-in"
                    ? "No account? Sign up"
                    : "Have an account? Sign in"}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
