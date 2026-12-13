import { useState, type ReactNode } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"

export function PasswordField({
  value,
  onChange,
  error,
  label = "Password",
  autoComplete,
  showRule,
  labelAside,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
  label?: string
  autoComplete: "current-password" | "new-password"
  /** Show the length rule as helper text (sign-up and reset). */
  showRule?: boolean
  /** Sits opposite the label (the sign-in "Forgot password?" link). */
  labelAside?: ReactNode
}) {
  const [visible, setVisible] = useState(false)
  const rule = showRule && !error
  const describedBy = error
    ? "password-error"
    : rule
      ? "password-rule"
      : undefined

  return (
    <Field data-invalid={!!error}>
      <div className="flex items-center justify-between">
        <FieldLabel htmlFor="password" className="text-xs">
          {label}
        </FieldLabel>
        {labelAside}
      </div>
      <InputGroup>
        <InputGroupInput
          id="password"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          maxLength={128}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-sm"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {rule && (
        <FieldDescription id="password-rule">
          At least 8 characters
        </FieldDescription>
      )}
      {error && <FieldError id="password-error">{error}</FieldError>}
    </Field>
  )
}
