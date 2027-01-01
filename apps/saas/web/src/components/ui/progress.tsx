import { Progress as ProgressPrimitive } from "@base-ui/react/progress"

import { cn } from "@/lib/utils"

export function Progress({
  value,
  max = 100,
  className,
  indicatorClassName,
  ...props
}: Omit<ProgressPrimitive.Root.Props, "value"> & {
  value: number
  indicatorClassName?: string
}) {
  const clamped = Math.min(max, Math.max(0, value))

  return (
    <ProgressPrimitive.Root
      value={clamped}
      max={max}
      className={cn("w-full", className)}
      {...props}
    >
      <ProgressPrimitive.Track className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <ProgressPrimitive.Indicator
          className={cn(
            "h-full rounded-full bg-primary transition-all duration-200",
            indicatorClassName
          )}
        />
      </ProgressPrimitive.Track>
    </ProgressPrimitive.Root>
  )
}
