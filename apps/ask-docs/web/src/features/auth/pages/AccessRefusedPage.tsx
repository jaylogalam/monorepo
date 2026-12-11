import { Button } from "@workspace/ui/components/button"

import { AuthHeading } from "../components/AuthHeading"
import { AuthLayout } from "../components/AuthLayout"
import { useMockAuth } from "../hooks/useMockAuth"

export function AccessRefusedPage() {
  const auth = useMockAuth()
  return (
    <AuthLayout title="Access needed">
      <AuthHeading title="Ask an admin for access">
        Your email isn't on the allowlist yet. Once an admin adds it, sign in
        again.
      </AuthHeading>
      <Button
        variant="outline"
        size="lg"
        className="w-full"
        onClick={auth.signOut}
      >
        Sign out
      </Button>
    </AuthLayout>
  )
}
