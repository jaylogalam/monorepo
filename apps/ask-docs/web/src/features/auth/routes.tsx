import { Route } from "react-router"

import { RedirectIfSignedIn } from "@/features/auth/components/RedirectIfSignedIn"
import { AccessRefusedPage } from "@/features/auth/pages/AccessRefusedPage"
import { ForgotPasswordPage } from "@/features/auth/pages/ForgotPasswordPage"
import { ResetPasswordPage } from "@/features/auth/pages/ResetPasswordPage"
import { SignInPage } from "@/features/auth/pages/SignInPage"
import { SignUpPage } from "@/features/auth/pages/SignUpPage"
import { VerifyEmailPage } from "@/features/auth/pages/VerifyEmailPage"

export const authRoutes = (
  <>
    <Route
      path="/sign-in"
      element={
        <RedirectIfSignedIn>
          <SignInPage />
        </RedirectIfSignedIn>
      }
    />
    <Route
      path="/sign-up"
      element={
        <RedirectIfSignedIn>
          <SignUpPage />
        </RedirectIfSignedIn>
      }
    />
    <Route path="/verify" element={<VerifyEmailPage />} />
    <Route path="/forgot" element={<ForgotPasswordPage />} />
    <Route path="/reset" element={<ResetPasswordPage />} />
    <Route path="/refused" element={<AccessRefusedPage />} />
  </>
)
