import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

export function EmailField({
  value,
  onChange,
  error,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
}) {
  return (
    <Field data-invalid={!!error} data-disabled={disabled}>
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input
        id="email"
        type="email"
        autoComplete="email"
        value={value}
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error ? "email-error" : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <FieldError id="email-error">{error}</FieldError>}
    </Field>
  )
}
