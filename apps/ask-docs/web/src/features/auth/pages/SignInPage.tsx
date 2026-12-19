import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { Link, useLocation, useNavigate } from "react-router"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { PageHeading } from "@/components/PageHeading"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  resendVerificationCode,
  signInWithPassword,
} from "@/features/auth/api/auth-actions"
import { savePendingEmail } from "@/features/auth/api/pending-email"
import { signInSchema, type SignInValues } from "@/features/auth/api/schemas"
import { AuthLayout } from "@/features/auth/components/AuthLayout"
import { CitationPreview } from "@/features/auth/components/CitationPreview"
import { PasswordField } from "@/features/auth/components/PasswordField"

type SignInLocationState = {
  email?: string
  passwordChanged?: boolean
} | null

export function SignInPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const locationState = location.state as SignInLocationState
  const [credentialsInvalid, setCredentialsInvalid] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: locationState?.email ?? "",
      password: "",
    },
  })

  useEffect(() => {
    document.title = "Sign in — AskDocs"
  }, [])

  useEffect(() => {
    if (!locationState?.passwordChanged) return
    toast.success("Password changed. Sign in with your new password.", {
      id: "password-changed",
    })
    void navigate("/sign-in", { replace: true, state: null })
  }, [locationState?.passwordChanged, navigate])

  async function onSubmit(values: SignInValues) {
    setCredentialsInvalid(false)
    const result = await signInWithPassword(values.email, values.password)
    if (result.ok) {
      void navigate("/", { replace: true })
      return
    }

    if (result.error.code === "EMAIL_NOT_VERIFIED") {
      savePendingEmail(values.email)
      await resendVerificationCode(values.email)
      void navigate("/verify", {
        state: { email: values.email, codeSent: true },
      })
      return
    }

    setCredentialsInvalid(true)
    toast.error(result.error.message, { id: "sign-in-error" })
  }

  const emailInvalid = Boolean(errors.email || credentialsInvalid)

  return (
    <AuthLayout
      description="Search company policies, handbooks, and technical manuals in one place—with every answer grounded in cited passages."
      asideExtra={<CitationPreview />}
    >
      <PageHeading title="Sign in">
        Enter your work email and password to continue.
      </PageHeading>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Field data-invalid={emailInvalid || undefined} className="gap-1.5">
          <FieldLabel htmlFor="sign-in-email">Email</FieldLabel>
          <Input
            id="sign-in-email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            disabled={isSubmitting}
            aria-invalid={emailInvalid || undefined}
            {...register("email", {
              onChange: () => setCredentialsInvalid(false),
            })}
          />
          {errors.email && <FieldError>{errors.email.message}</FieldError>}
        </Field>

        <PasswordField
          id="sign-in-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          disabled={isSubmitting}
          invalid={credentialsInvalid}
          error={errors.password?.message}
          labelAction={
            <Link
              to="/forgot"
              className="text-sm font-medium text-primary hover:underline"
            >
              Forgot password?
            </Link>
          }
          {...register("password", {
            onChange: () => setCredentialsInvalid(false),
          })}
        />

        <Button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-10 w-full"
        >
          {isSubmitting ? (
            <>
              <Spinner />
              <span>Signing in…</span>
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        New to AskDocs?{" "}
        <Link
          to="/sign-up"
          className="font-medium text-primary hover:underline"
        >
          Create account
        </Link>
      </p>
    </AuthLayout>
  )
}
