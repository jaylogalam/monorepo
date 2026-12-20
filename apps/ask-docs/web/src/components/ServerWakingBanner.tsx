/** Always mounted so screen readers announce the text when it appears. */
export function ServerWakingBanner({ visible }: { visible: boolean }) {
  return (
    <div role="status">
      {visible && (
        <p className="bg-muted px-4 py-2 text-center text-sm text-muted-foreground">
          Starting the server…
        </p>
      )}
    </div>
  )
}
