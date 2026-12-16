import { LogOutIcon } from "lucide-react"
import { useNavigate, useSearchParams } from "react-router"

import { Button } from "@/components/ui/button"

import { PageHeading } from "@/components/PageHeading"

import { AuthLayout } from "../components/AuthLayout"
import { useSignOut } from "../hooks"

export function AccessRefusedPage() {
  const signOut = useSignOut()
  const navigate = useNavigate()
  const email = useSearchParams()[0].get("email")
  return (
    <AuthLayout
      title="Access needed"
      description="AskDocs is restricted to allowlisted company members."
    >
      <div className="flex flex-col gap-5 rounded-lg border bg-card p-8">
        <PageHeading title="Ask an admin for access">
          {email ? (
            <>
              You signed in as{" "}
              <span className="font-medium text-foreground">{email}</span>, but
              that email isn't on the AskDocs allowlist yet.
            </>
          ) : (
            "Your email isn't on the AskDocs allowlist yet."
          )}{" "}
          Ask a workspace admin to add your address under Members.
        </PageHeading>
        <div className="pt-2">
          <Button
            variant="outline"
            size="lg"
            className="bg-card dark:bg-card"
            onClick={() =>
              signOut.mutate(undefined, {
                onSuccess: () => navigate("/sign-in"),
              })
            }
          >
            <LogOutIcon aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </div>
    </AuthLayout>
  )
}
