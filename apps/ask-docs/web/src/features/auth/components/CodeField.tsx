import { useContext } from "react"
import { OTPInputContext, REGEXP_ONLY_DIGITS } from "input-otp"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { InputOTP } from "@/components/ui/input-otp"

const LENGTH = 6

/** One digit box; filled boxes take the primary border. */
function Slot({ index }: { index: number }) {
  const { slots } = useContext(OTPInputContext)
  const { char, isActive } = slots[index] ?? {}
  return (
    <div
      data-active={isActive}
      data-filled={!!char}
      className="flex h-14 items-center justify-center rounded border border-input bg-card font-mono text-[22px] in-data-[disabled=true]:cursor-not-allowed in-data-[disabled=true]:border-destructive in-data-[disabled=true]:bg-muted in-data-[disabled=true]:text-muted-foreground in-data-[invalid=true]:border-destructive data-[active=true]:border-ring data-[active=true]:ring-1 data-[active=true]:ring-ring data-[filled=true]:border-primary"
    >
      {char ?? <span className="text-muted-foreground/60">·</span>}
    </div>
  )
}

/** Six-digit code as a row of digit boxes. Pasting fills every tab. */
export function CodeField({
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
      <FieldLabel htmlFor="code" className="text-xs">
        6-digit code
      </FieldLabel>
      <InputOTP
        id="code"
        maxLength={LENGTH}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={value}
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error ? "code-error" : undefined}
        containerClassName="grid grid-cols-6 gap-2.5"
        onChange={onChange}
      >
        {Array.from({ length: LENGTH }, (_, i) => (
          <Slot key={i} index={i} />
        ))}
      </InputOTP>
      {error && <FieldError id="code-error">{error}</FieldError>}
    </Field>
  )
}
