import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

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
      <FieldLabel htmlFor="email" className="text-xs">
        Email
      </FieldLabel>
      <Input
        id="email"
        type="email"
        autoComplete="email"
        placeholder="name@company.com"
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
