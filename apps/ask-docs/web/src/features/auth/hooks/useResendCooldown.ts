import { useCallback, useEffect, useState } from "react"

/** Seconds left before a code can be requested again; starts counting at once. */
export function useResendCooldown(seconds = 30) {
  const [until, setUntil] = useState(() => Date.now() + seconds * 1000)
  const [remaining, setRemaining] = useState(seconds)

  useEffect(() => {
    const tick = () =>
      setRemaining(Math.max(0, Math.ceil((until - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [until])

  const restart = useCallback(
    () => setUntil(Date.now() + seconds * 1000),
    [seconds]
  )
  return { remaining, restart }
}
