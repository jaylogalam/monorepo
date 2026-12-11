import { Navigate, Route } from "react-router"

import { AuthPrototypeShell } from "./AuthPrototypeShell"
import { AccessRefusedPage } from "./pages/AccessRefusedPage"
import { AskLandingPage } from "./pages/AskLandingPage"
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage"
import { ResetPasswordPage } from "./pages/ResetPasswordPage"
import { SignInPage } from "./pages/SignInPage"
import { SignUpPage } from "./pages/SignUpPage"
import { VerifyEmailPage } from "./pages/VerifyEmailPage"
import { authPaths } from "./paths"

/** The /dev/auth/* tree; App.tsx mounts it in development only. */
export const authPrototypeRoute = (
  <Route path="/dev/auth" element={<AuthPrototypeShell />}>
    <Route index element={<Navigate to={authPaths.signIn} replace />} />
    <Route path="sign-in" element={<SignInPage />} />
    <Route path="sign-up" element={<SignUpPage />} />
    <Route path="verify" element={<VerifyEmailPage />} />
    <Route path="forgot" element={<ForgotPasswordPage />} />
    <Route path="reset" element={<ResetPasswordPage />} />
    <Route path="refused" element={<AccessRefusedPage />} />
    <Route path="ask" element={<AskLandingPage />} />
  </Route>
)
