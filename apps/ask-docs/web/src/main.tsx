import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import "./styles/globals.css"
import { App } from "./App.tsx"
import { ThemeProvider } from "@/components/ui/theme-provider.tsx"
import { registerForbiddenHandler } from "@/lib/api"

const queryClient = new QueryClient()

registerForbiddenHandler((detail, path) => {
  if (detail === "Ask an admin for access" && path !== "/me") {
    void queryClient.invalidateQueries({ queryKey: ["auth", "me"] })
    if (window.location.pathname !== "/refused") {
      window.location.assign("/refused")
    }
  } else if (detail === "Admin access required") {
    void queryClient.invalidateQueries({ queryKey: ["auth", "me"] })
    if (window.location.pathname !== "/") {
      window.location.assign("/")
    }
  }
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>
)
