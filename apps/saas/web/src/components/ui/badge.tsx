import { cva, type VariantProps } from "class-variance-authority"
import type * as React from "react"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-muted text-muted-foreground",
        info: "bg-primary/10 text-primary dark:bg-primary/20",
        success:
          "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
        warning:
          "bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
        destructive:
          "bg-destructive/12 text-destructive dark:bg-destructive/20",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

type BadgeProps = React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    dot?: boolean
  }

export function Badge({
  className,
  variant = "default",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  const dotColor =
    variant === "success"
      ? "bg-emerald-600 dark:bg-emerald-400"
      : variant === "warning"
        ? "bg-amber-600 dark:bg-amber-400"
        : variant === "destructive"
          ? "bg-destructive"
          : variant === "info"
            ? "bg-primary"
            : "bg-muted-foreground"

  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot ? (
        <span
          className={cn("size-1.5 rounded-full", dotColor)}
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  )
}
