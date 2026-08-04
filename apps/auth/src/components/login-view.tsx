import { useForm } from "@tanstack/react-form"
import { LogIn, Sparkles } from "lucide-react"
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

export function LoginView() {
  const navigate = useNavigate()
  const { login } = useAuth()

  // ponytail: Client-side simulated authentication with TanStack Form. Ceiling: No server-side session cookies or OAuth. Upgrade path: Connect form submission to backend auth API.
  const form = useForm({
    defaultValues: {
      email: "alex.rivera@example.com",
      password: "password123",
    },
    onSubmit: async ({ value }) => {
      // Simulate network request
      await new Promise((resolve) => setTimeout(resolve, 400))

      const nameFromEmail =
        value.email.split("@")[0].replace(/[._-]/g, " ") || "Alex Rivera"
      const formattedName = nameFromEmail
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")

      login({
        id: "usr_" + Math.random().toString(36).slice(2, 9),
        name: formattedName,
        email: value.email,
        role: "Product Designer",
        createdAt: new Date().toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        }),
      })

      navigate("/")
    },
  })

  const handleFillDemo = () => {
    form.setFieldValue("email", "alex.rivera@example.com")
    form.setFieldValue("password", "password123")
  }

  return (
    <div className="flex w-full justify-center p-4">
      <Card className="w-full max-w-md shadow-xl transition-all duration-300">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Welcome back
          </CardTitle>
          <CardDescription className="text-sm">
            Enter your credentials to sign in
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
                      <div className="flex items-center justify-between">
                        <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                        <button
                          type="button"
                          onClick={handleFillDemo}
                          className="text-xs text-muted-foreground transition-colors hover:text-primary"
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="password"
                        placeholder="••••••••"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={isInvalid}
                        autoComplete="current-password"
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
                  <LogIn data-icon="inline-start" />
                  {isSubmitting ? "Signing in..." : "Sign In"}
                </Button>
              )}
            </form.Subscribe>
          </CardContent>

          <CardFooter className="flex flex-col gap-3 text-center">
            <div className="mt-4 flex items-center justify-center gap-1 text-sm text-muted-foreground">
              <span>Don&apos;t have an account?</span>
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 font-medium"
                onClick={() => navigate("/signup")}
              >
                Sign up
              </Button>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="text-muted-foreground"
              onClick={handleFillDemo}
            >
              <Sparkles data-icon="inline-start" />
              Fill demo credentials
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
