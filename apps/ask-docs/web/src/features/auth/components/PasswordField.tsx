import { useState, type ComponentProps, type ReactNode } from "react"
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

type PasswordFieldProps = Omit<ComponentProps<"input">, "type" | "id"> & {
  id: string
  label: string
  invalid?: boolean
  error?: string
  helperText?: string
  labelAction?: ReactNode
}

export function PasswordField({
  id,
  label,
  disabled,
  invalid,
  error,
  helperText,
  labelAction,
  ...inputProps
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const hasError = Boolean(invalid || error)
  const helperId = helperText ? `${id}-helper` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy =
    [helperId, errorId].filter(Boolean).join(" ") || undefined

  return (
    <Field data-invalid={hasError || undefined} className="gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {labelAction}
      </div>

      <InputGroup data-disabled={disabled || undefined}>
        <InputGroupInput
          id={id}
          type={visible ? "text" : "password"}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          {...inputProps}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            disabled={disabled}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible((prev) => !prev)}
          >
            {visible ? (
              <EyeOffIcon aria-hidden="true" />
            ) : (
              <EyeIcon aria-hidden="true" />
            )}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>

      {helperText && (
        <FieldDescription id={helperId} className="text-xs">
          {helperText}
        </FieldDescription>
      )}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  )
}
