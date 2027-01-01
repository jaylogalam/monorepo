import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { ROLE_DEFINITIONS, type Role } from "@/lib/workspace"

export function RoleBadge({
  role,
  className,
}: {
  role: Role
  className?: string
}) {
  if (role === "Owner") {
    return (
      <Badge variant="info" className={cn("font-mono", className)}>
        Owner
      </Badge>
    )
  }
  if (role === "Admin") {
    return (
      <Badge
        variant="default"
        className={cn("font-mono text-foreground", className)}
      >
        Admin
      </Badge>
    )
  }
  if (role === "Viewer") {
    return (
      <Badge
        variant="default"
        className={cn(
          "border border-border bg-transparent font-mono text-muted-foreground",
          className
        )}
      >
        Viewer
      </Badge>
    )
  }
  return (
    <Badge variant="default" className={cn("font-mono", className)}>
      Member
    </Badge>
  )
}

type RoleSelectorProps = {
  roles: Role[]
  value: Role
  onChange: (role: Role) => void
  currentRole?: Role
  name: string
  ariaLabel?: string
  disabled?: boolean
}

export function RoleSelector({
  roles,
  value,
  onChange,
  currentRole,
  name,
  ariaLabel,
  disabled = false,
}: RoleSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex flex-col gap-2"
    >
      {roles.map((role) => {
        const selected = value === role
        const isCurrent = currentRole === role
        const definition = ROLE_DEFINITIONS[role]
        return (
          <label
            key={role}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-md border px-3.5 py-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              selected
                ? "border-primary/60 bg-primary/5"
                : "border-border bg-background hover:bg-muted/50",
              disabled && "cursor-not-allowed opacity-60"
            )}
          >
            <input
              type="radio"
              name={name}
              value={role}
              checked={selected}
              disabled={disabled}
              onChange={() => onChange(role)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                selected
                  ? "border-primary bg-primary"
                  : "border-input bg-background"
              )}
            >
              {selected ? (
                <span className="size-1.5 rounded-full bg-primary-foreground" />
              ) : null}
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">
                  {definition.role}
                </span>
                {isCurrent ? (
                  <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[11px] leading-none text-muted-foreground">
                    Current
                  </span>
                ) : null}
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                {definition.summary}
              </span>
            </span>
          </label>
        )
      })}
    </div>
  )
}
