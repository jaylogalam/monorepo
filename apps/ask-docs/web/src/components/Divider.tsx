/** "or" between the form and the Google button. */
export function Divider() {
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="flex-1 border-t" />
      <span className="text-[13px] text-muted-foreground">or</span>
      <div className="flex-1 border-t" />
    </div>
  )
}
