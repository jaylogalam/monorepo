import { CircleUserIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

/** Placeholder for P8; not wired to anything. */
export function GoogleButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full gap-2.5 bg-card hover:bg-accent dark:bg-card"
      disabled
    >
      <CircleUserIcon className="text-primary" aria-hidden="true" />
      Continue with Google
    </Button>
  )
}
