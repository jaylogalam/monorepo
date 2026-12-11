import { useContext } from "react"
import { OTPInputContext, REGEXP_ONLY_DIGITS } from "input-otp"

import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { InputOTP } from "@workspace/ui/components/input-otp"

const LENGTH = 6

/** One stamped index tab; the digit presses in when typed. */
function Tab({ index }: { index: number }) {
  const { slots } = useContext(OTPInputContext)
  const { char, isActive } = slots[index] ?? {}
  return (
    <div
      data-active={isActive}
      className="flex size-12 items-center justify-center rounded-md border border-input bg-card font-heading text-2xl font-semibold shadow-xs in-data-[invalid=true]:border-destructive data-[active=true]:border-ring data-[active=true]:ring-3 data-[active=true]:ring-ring/30 sm:size-14"
    >
      {char && (
        <span key={char} className="motion-safe:animate-[stamp_150ms_ease-out]">
          {char}
        </span>
      )}
    </div>
  )
}

/** Six-digit code as a row of index tabs. Pasting fills every tab. */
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
      <FieldLabel htmlFor="code">6-digit code</FieldLabel>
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
        containerClassName="gap-2"
        onChange={onChange}
      >
        {Array.from({ length: LENGTH }, (_, i) => (
          <Tab key={i} index={i} />
        ))}
      </InputOTP>
      {error && <FieldError id="code-error">{error}</FieldError>}
    </Field>
  )
}
