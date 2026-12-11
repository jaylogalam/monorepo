import { Outlet } from "react-router"

import { ServerWakingBanner } from "./components/ServerWakingBanner"
import { useMockServerWaking } from "./hooks/useMockServerWaking"
import { ScenarioToolbar } from "./mocks/ScenarioToolbar"

/** Frame for every /dev/auth/* page: wake-up banner, page, scenario toolbar. */
export function AuthPrototypeShell() {
  const waking = useMockServerWaking()
  return (
    <div className="flex min-h-svh flex-col">
      <ServerWakingBanner visible={waking} />
      <Outlet />
      <ScenarioToolbar />
    </div>
  )
}
