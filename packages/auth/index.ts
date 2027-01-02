interface AuthClient {
  signUpWithPassword(email: string, password: string): any
  signInWithPassword(email: string, password: string): any
  signOut(): any
  verifyEmailCode(email: string, otp: string): any
  resendVerificationCode(email: string): any
  sendPasswordResetCode(email: string): any
  resetPasswordWithCode(email: string, otp: string, password: string): any
}
