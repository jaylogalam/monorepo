import { Moon, Sun } from "lucide-react"
import { Link, useLocation, useNavigate } from "react-router-dom"

import { Button } from "@workspace/ui/components/button"

import { useAuth } from "../context/auth-context"
import { useTheme } from "./theme-provider"

export function Navbar() {
  const { theme, setTheme } = useTheme()
  const { currentUser, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark")
  }

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link
          to={currentUser ? "/" : "/login"}
          className="flex items-center gap-2.5 text-left font-semibold tracking-tight transition-opacity hover:opacity-80"
        >
          <div className="flex flex-col leading-none">
            <span className="text-base font-bold">Auth App</span>
          </div>
        </Link>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {currentUser ? (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Log out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Button
                variant={location.pathname === "/login" ? "default" : "ghost"}
                size="sm"
              >
                <Link to="/login">Sign In</Link>
              </Button>
              <Button
                variant={location.pathname === "/signup" ? "default" : "ghost"}
                size="sm"
              >
                <Link to="/signup">Sign Up</Link>
              </Button>
            </div>
          )}

          {/* Theme Toggle Button */}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="text-muted-foreground hover:text-foreground"
          >
            {theme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </header>
  )
}
