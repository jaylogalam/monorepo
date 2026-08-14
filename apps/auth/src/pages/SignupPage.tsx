import { useForm } from "@tanstack/react-form"
import { UserPlus } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { useAuth } from "../context/auth-context"

export function SignupView() {
  const navigate = useNavigate()
  const { signup } = useAuth()

  // ponytail: TanStack Form with client validation. Ceiling: No server-side uniqueness constraint checks or email verification. Upgrade path: Connect to backend signup API.
  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    onSubmit: async ({ value }) => {
      await new Promise((resolve) => setTimeout(resolve, 400))

      signup({
        id: "usr_" + Math.random().toString(36).slice(2, 9),
        name: value.name.trim(),
        email: value.email.trim(),
        role: "New Member",
        createdAt: new Date().toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        }),
      })

      navigate("/")
    },
  })

  return (
    <div className="flex w-full justify-center p-4">
      <Card className="w-full max-w-md shadow-xl transition-all duration-300">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Create an account
          </CardTitle>
          <CardDescription className="text-sm">
            Enter your details below to get started
          </CardDescription>
        </CardHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            form.handleSubmit()
          }}
        >
          <CardContent className="flex flex-col gap-5">
            <FieldGroup>
              <form.Field
                name="name"
                validators={{
                  onChange: ({ value }) => {
                    if (!value || !value.trim()) {
                      return "Full name is required."
                    }
                    return undefined
                  },
                }}
              >
                {(field) => {
                  const error = field.state.meta.errors[0]
                  const isInvalid = Boolean(error && field.state.meta.isTouched)
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Full Name</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="text"
                        placeholder="Jane Doe"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={isInvalid}
                        autoComplete="name"
                      />
                      {isInvalid && error && (
                        <FieldError errors={[{ message: String(error) }]} />
                      )}
                    </Field>
                  )
                }}
              </form.Field>

              <form.Field
                name="email"
                validators={{
                  onChange: ({ value }) => {
                    if (!value || !value.trim()) {
                      return "Email address is required."
                    }
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                      return "Please enter a valid email address."
                    }
                    return undefined
                  },
                }}
              >
                {(field) => {
                  const error = field.state.meta.errors[0]
                  const isInvalid = Boolean(error && field.state.meta.isTouched)
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="email"
                        placeholder="name@example.com"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={isInvalid}
                        autoComplete="email"
                      />
                      {isInvalid && error && (
                        <FieldError errors={[{ message: String(error) }]} />
                      )}
                    </Field>
                  )
                }}
              </form.Field>

              <form.Field
                name="password"
                validators={{
                  onChange: ({ value }) => {
                    if (!value) {
                      return "Password is required."
                    }
                    if (value.length < 6) {
                      return "Password must be at least 6 characters."
                    }
                    return undefined
                  },
                }}
              >
                {(field) => {
                  const error = field.state.meta.errors[0]
                  const isInvalid = Boolean(error && field.state.meta.isTouched)
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="password"
                        placeholder="••••••••"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={isInvalid}
                        autoComplete="new-password"
                      />
                      {isInvalid && error && (
                        <FieldError errors={[{ message: String(error) }]} />
                      )}
                    </Field>
                  )
                }}
              </form.Field>

              <form.Field
                name="confirmPassword"
                validators={{
                  onChangeListenTo: ["password"],
                  onChange: ({ value, fieldApi }) => {
                    if (!value) {
                      return "Please confirm your password."
                    }
                    if (value !== fieldApi.form.getFieldValue("password")) {
                      return "Passwords do not match."
                    }
                    return undefined
                  },
                }}
              >
                {(field) => {
                  const error = field.state.meta.errors[0]
                  const isInvalid = Boolean(error && field.state.meta.isTouched)
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>
                        Confirm Password
                      </FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="password"
                        placeholder="••••••••"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={isInvalid}
                        autoComplete="new-password"
                      />
                      {isInvalid && error && (
                        <FieldError errors={[{ message: String(error) }]} />
                      )}
                    </Field>
                  )
                }}
              </form.Field>
            </FieldGroup>

            <form.Subscribe
              selector={(state) => [state.canSubmit, state.isSubmitting]}
            >
              {([canSubmit, isSubmitting]) => (
                <Button
                  type="submit"
                  disabled={!canSubmit || isSubmitting}
                  className="w-full font-medium"
                >
                  <UserPlus data-icon="inline-start" />
                  {isSubmitting ? "Creating account..." : "Sign Up"}
                </Button>
              )}
            </form.Subscribe>
          </CardContent>

          <CardFooter className="flex flex-col gap-2 text-center">
            <div className="mt-4 flex items-center justify-center gap-1 text-sm text-muted-foreground">
              <span>Already have an account?</span>
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 font-medium"
                onClick={() => navigate("/login")}
              >
                Sign in
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
