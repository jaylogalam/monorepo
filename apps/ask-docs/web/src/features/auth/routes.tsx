import { Route } from "react-router"

import { AccessRefusedPage } from "./pages/AccessRefusedPage"
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage"
import { ResetPasswordPage } from "./pages/ResetPasswordPage"
import { SignInPage } from "./pages/SignInPage"
import { SignUpPage } from "./pages/SignUpPage"
import { VerifyEmailPage } from "./pages/VerifyEmailPage"

/** The sign-in, sign-up, verification, password reset, and refusal routes. */
export const authRoutes = (
  <>
    <Route path="/sign-in" element={<SignInPage />} />
    <Route path="/sign-up" element={<SignUpPage />} />
    <Route path="/verify" element={<VerifyEmailPage />} />
    <Route path="/forgot" element={<ForgotPasswordPage />} />
    <Route path="/reset" element={<ResetPasswordPage />} />
    <Route path="/refused" element={<AccessRefusedPage />} />
  </>
)
