import { Button } from "@workspace/ui/components/button"

/** Placeholder for P8; not wired to anything. */
export function GoogleButton() {
  return (
    <div className="flex flex-col gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        disabled
        aria-describedby="google-hint"
      >
        Continue with Google
      </Button>
      <p id="google-hint" className="text-center text-sm text-muted-foreground">
        Coming soon
      </p>
    </div>
  )
}
