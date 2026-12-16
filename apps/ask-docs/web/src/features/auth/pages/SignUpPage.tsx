import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { PageHeading } from "@/components/PageHeading"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { signUpWithPassword } from "@/features/auth/api/auth-actions"
import { savePendingEmail } from "@/features/auth/api/pending-email"
import { signUpSchema, type SignUpValues } from "@/features/auth/api/schemas"
import { AuthLayout } from "@/features/auth/components/AuthLayout"
import { PasswordField } from "@/features/auth/components/PasswordField"

export function SignUpPage() {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "" },
  })

  useEffect(() => {
    document.title = "Create account — AskDocs"
  }, [])

  async function onSubmit(values: SignUpValues) {
    const result = await signUpWithPassword(values.email, values.password)
    if (result.ok) {
      savePendingEmail(values.email)
      void navigate("/verify", { state: { email: values.email } })
      return
    }
    toast.error(result.error.message, { id: "sign-up-error" })
  }

  return (
    <AuthLayout description="Create your account using your allowlisted company email to search handbooks, policies, and guides.">
      <PageHeading title="Create account">
        Sign up with your work email address.
      </PageHeading>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Field
          data-invalid={Boolean(errors.email) || undefined}
          className="gap-1.5"
        >
          <FieldLabel htmlFor="sign-up-email">Email</FieldLabel>
          <Input
            id="sign-up-email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.email) || undefined}
            {...register("email")}
          />
          {errors.email && <FieldError>{errors.email.message}</FieldError>}
        </Field>

        <PasswordField
          id="sign-up-password"
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          helperText="At least 8 characters"
          disabled={isSubmitting}
          error={errors.password?.message}
          {...register("password")}
        />

        <Button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-10 w-full"
        >
          {isSubmitting ? (
            <>
              <Spinner />
              <span>Creating account…</span>
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          to="/sign-in"
          className="font-medium text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
