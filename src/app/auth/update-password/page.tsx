import { ResetPasswordForm } from "@/src/components/password-recovery";

// Preserve the old route while showing the current code-based reset flow.
export default function LegacyUpdatePasswordPage() {
  return <ResetPasswordForm />;
}
