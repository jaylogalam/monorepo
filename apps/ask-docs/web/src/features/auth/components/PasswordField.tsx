import { useState } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"

import { passwordRule } from "../copy"

export function PasswordField({
  value,
  onChange,
  error,
  label = "Password",
  autoComplete,
  showRule,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
  label?: string
  autoComplete: "current-password" | "new-password"
  /** Show the length rule as helper text (sign-up and reset). */
  showRule?: boolean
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
      <FieldLabel htmlFor="password">{label}</FieldLabel>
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
        <FieldDescription id="password-rule">{passwordRule}</FieldDescription>
      )}
      {error && <FieldError id="password-error">{error}</FieldError>}
    </Field>
  )
}
