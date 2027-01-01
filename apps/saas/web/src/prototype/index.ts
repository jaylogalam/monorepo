/**
 * Temporary UI prototype layer (configs, seed data, in-memory state/actions, and dev controls).
 *
 * Removal checklist once the backend is integrated and in production:
 * 1. Delete `web/src/prototype/`.
 * 2. In `web/src/App.tsx`, replace `usePrototypeWorkspace` with real API/auth hooks.
 * 3. Remove `<PrototypeChrome>` from `web/src/App.tsx` and the optional prototype preview
 *    props passed to `OrganizationOnboardingPage`.
 */

export { PROTOTYPE_CONFIG, type BillingPreviewState } from "./config"
export { PrototypeChrome } from "./prototype-chrome"
export { usePrototypeWorkspace } from "./use-prototype-workspace"
