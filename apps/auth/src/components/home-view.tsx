import {
  CheckCircle2,
  Clock,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"

import { useAuth } from "../context/auth-context"

export function HomeView() {
  const navigate = useNavigate()
  const { currentUser, logout } = useAuth()

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  if (!currentUser) {
    return null
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Top Welcome / Hero Card */}
      <Card className="w-full shadow-lg">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar size="lg" className="size-14 border border-border">
              <AvatarFallback className="bg-primary text-base font-semibold text-primary-foreground">
                {getInitials(currentUser.name || currentUser.email)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <CardTitle className="text-xl font-bold">
                  {currentUser.name || "Welcome Back"}
                </CardTitle>
                <Badge variant="secondary" className="font-normal">
                  {currentUser.role || "Active Member"}
                </Badge>
              </div>
              <CardDescription className="flex items-center gap-1.5 text-xs sm:text-sm">
                <Mail className="size-3.5" />
                {currentUser.email}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 text-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserIcon className="size-4 text-primary" />
              <CardTitle className="text-base">Profile Details</CardTitle>
            </div>
            <Badge variant="secondary">Personal</Badge>
          </div>
          <CardDescription>
            Manage your personal preferences and credentials
          </CardDescription>
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <span className="text-muted-foreground">User ID</span>
            <span className="font-mono text-xs text-foreground">
              {currentUser.id}
            </span>
          </div>
          <div className="flex items-center justify-between border-b border-border/50 pb-2">
            <span className="text-muted-foreground">Display Name</span>
            <span className="font-medium text-foreground">
              {currentUser.name}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Primary Email</span>
            <span className="font-medium text-foreground">
              {currentUser.email}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
