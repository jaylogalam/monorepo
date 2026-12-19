import { REGEXP_ONLY_DIGITS, type RenderProps, type SlotProps } from "input-otp"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { InputOTP } from "@/components/ui/input-otp"
import { cn } from "@/lib/utils"

type OtpSlotProps = {
  slot: SlotProps
  invalid?: boolean
  disabled?: boolean
}

function OtpSlot({ slot, invalid, disabled }: OtpSlotProps) {
  const { char, hasFakeCaret, isActive } = slot

  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      className={cn(
        "relative flex h-14 items-center justify-center rounded border border-input bg-card font-mono text-lg text-foreground transition-colors",
        char && !invalid && "border-primary",
        isActive && "z-10 border-ring ring-1 ring-ring",
        invalid && "border-destructive",
        invalid && isActive && "ring-destructive",
        disabled &&
          "cursor-not-allowed bg-muted text-muted-foreground opacity-60"
      )}
    >
      {char ??
        (!hasFakeCaret && (
          <span
            className="text-muted-foreground/60 select-none"
            aria-hidden="true"
          >
            ·
          </span>
        ))}
      {hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-5 w-px animate-caret-blink bg-foreground duration-1000" />
        </div>
      )}
    </div>
  )
}

type OtpCodeFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onComplete?: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  autoFocus?: boolean
  error?: string
}

export function OtpCodeField({
  id,
  label,
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
  autoFocus,
  error,
}: OtpCodeFieldProps) {
  const hasError = Boolean(invalid || error)

  return (
    <Field data-invalid={hasError || undefined} className="gap-2">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputOTP
        id={id}
        maxLength={6}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        disabled={disabled}
        value={value}
        onChange={onChange}
        onComplete={onComplete}
        aria-invalid={hasError || undefined}
        containerClassName="w-full"
        render={({ slots }: RenderProps) => (
          <div className="grid w-full grid-cols-6 gap-2.5">
            {slots.map((slot, index) => (
              <OtpSlot
                key={index}
                slot={slot}
                invalid={hasError}
                disabled={disabled}
              />
            ))}
          </div>
        )}
      />
      {error && <FieldError>{error}</FieldError>}
    </Field>
  )
}
