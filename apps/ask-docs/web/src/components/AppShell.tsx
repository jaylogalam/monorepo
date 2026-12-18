import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link, NavLink, useNavigate } from "react-router"
import { BookOpenIcon, UserIcon } from "lucide-react"

import { isAdminRole, useSignOut, type SessionUser } from "@/features/auth"

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `border-b-2 pb-1 text-sm font-medium md:py-5 ${
    isActive
      ? "border-primary text-primary"
      : "border-transparent text-muted-foreground hover:text-foreground"
  }`

function AccountMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const signOut = useSignOut()
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener("click", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("click", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus:ring-1 focus:ring-ring focus:outline-none"
      >
        <UserIcon className="size-5" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          aria-labelledby="account-menu-label"
          className="absolute top-full right-0 z-30 mt-2 w-60 rounded-md border bg-card py-1.5 shadow-sm"
        >
          <div className="border-b px-4 py-2.5">
            <p id="account-menu-label" className="truncate text-[13px]">
              {user.email}
            </p>
            <p
              className={`mt-0.5 font-mono text-xs tracking-wider uppercase ${
                isAdminRole(user.role)
                  ? "text-primary"
                  : "text-muted-foreground"
              }`}
            >
              {user.role}
            </p>
          </div>
          <div className="pt-1">
            <button
              type="button"
              role="menuitem"
              className="w-full px-4 py-2 text-left text-xs font-medium text-primary hover:bg-muted"
              onClick={() =>
                signOut.mutate(undefined, {
                  onSuccess: () => navigate("/sign-in"),
                })
              }
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Top bar shared by the signed-in pages (desktop row, compact two-row on mobile). */
export function AppShell({
  user,
  headerActions,
  children,
}: {
  user: SessionUser
  headerActions?: ReactNode
  children: ReactNode
}) {
  const admin = isAdminRole(user.role)
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b bg-card">
        <div className="flex flex-wrap items-center justify-between gap-x-8 px-4 py-3 md:h-16 md:flex-nowrap md:px-8 md:py-0">
          <div className="flex items-center gap-8 md:flex-1">
            <Link to="/" className="flex items-center gap-2 text-primary">
              <BookOpenIcon className="size-5 shrink-0" aria-hidden="true" />
              <span className="font-heading text-lg font-semibold">
                AskDocs
              </span>
            </Link>
            <nav
              aria-label="Primary"
              className="order-last mt-2.5 flex w-full items-center gap-5 border-t pt-2 md:order-none md:mt-0 md:w-auto md:gap-6 md:border-0 md:pt-0"
            >
              <NavLink to="/" end className={linkClass}>
                Ask
              </NavLink>
              <NavLink to="/documents" className={linkClass}>
                Documents
              </NavLink>
              {admin && (
                <>
                  <NavLink to="/members" className={linkClass}>
                    Members
                  </NavLink>
                  <NavLink to="/usage" className={linkClass}>
                    Usage
                  </NavLink>
                </>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-1">
            {headerActions}
            <AccountMenu user={user} />
          </div>
        </div>
      </header>
      {children}
    </div>
  )
}
