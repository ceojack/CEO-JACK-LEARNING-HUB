"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { createClient } from "@/src/utils/supabase/client";

type Step = "email" | "code" | "mfa" | "password";
const CODE_TTL_MS = 60_000;
const RESEND_COOLDOWN_MS = 30_000;

const fieldClass = "mt-2 min-h-12 w-full rounded-xl border border-neutral-300 bg-white px-4 text-base text-neutral-950 outline-none transition placeholder:text-neutral-400 focus:border-neutral-950 focus:ring-2 focus:ring-neutral-200";
const buttonClass = "flex min-h-12 w-full items-center justify-center rounded-full bg-black px-5 text-base font-bold text-white transition hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-wait disabled:opacity-50";

function ResetShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 py-8 text-neutral-950 sm:px-6">
      <section className="w-full max-w-[400px] rounded-3xl border border-neutral-100 bg-white px-6 py-8 sm:px-10 sm:py-10">
        <Link href="/" className="mb-8 inline-flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black" aria-label="CEO JACK Learning Hub home">
          <span className="grid size-10 place-items-center rounded-full bg-black text-sm font-extrabold text-white">CJ</span>
          <span className="leading-tight"><strong className="block text-sm font-bold">CEO JACK</strong><span className="text-[10px] font-semibold tracking-[0.16em] text-neutral-500">LEARNING HUB</span></span>
        </Link>
        {children}
      </section>
    </main>
  );
}

export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(() => typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("email") ?? "");
  const [code, setCode] = useState<string[]>(Array(6).fill(""));
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaFactorId, setMfaFactorId] = useState("");
  const [mfaFactorType, setMfaFactorType] = useState<"totp" | "phone" | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [codeExpiresAt, setCodeExpiresAt] = useState<number | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(null);
  const [codeRejectedAsExpired, setCodeRejectedAsExpired] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const codeRefs = useRef<Array<HTMLInputElement | null>>([]);
  const passwordRules = [
    { label: "At least 6 characters", met: password.length >= 6 },
    { label: "One lowercase letter", met: /[a-z]/.test(password) },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One number", met: /\d/.test(password) },
  ];
  const missingPasswordRules = passwordRules.filter((rule) => !rule.met);

  useEffect(() => {
    if (step !== "code") return;
    const updateClock = () => setNow(Date.now());
    const timer = window.setInterval(updateClock, 250);
    return () => window.clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => router.replace("/auth?mode=signin&message=Password%20changed%20successfully"), 2200);
    return () => window.clearTimeout(timer);
  }, [success, router]);

  const secondsLeft = codeExpiresAt === null ? 0 : Math.max(0, Math.ceil((codeExpiresAt - now) / 1000));
  const resendSecondsLeft = resendAvailableAt === null ? 0 : Math.max(0, Math.ceil((resendAvailableAt - now) / 1000));
  const codeExpired = codeExpiresAt !== null && secondsLeft === 0;
  const codeUnavailable = codeExpired || codeRejectedAsExpired;
  const formattedExpiry = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  async function requestCode(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const isResend = step === "code";
    const requestedAt = Date.now();
    setError("");
    if (isResend) setResendAvailableAt(requestedAt + RESEND_COOLDOWN_MS);
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: requestError } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (requestError) throw requestError;
      const sentAt = Date.now();
      setStep("code");
      setNow(sentAt);
      setCodeExpiresAt(sentAt + CODE_TTL_MS);
      setResendAvailableAt(sentAt + RESEND_COOLDOWN_MS);
      setCodeRejectedAsExpired(false);
      setCode(Array(6).fill(""));
      requestAnimationFrame(() => codeRefs.current[0]?.focus());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn’t send a code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (codeUnavailable) return;
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.join(""), type: "recovery" });
      if (verifyError) {
        const message = verifyError.message.toLowerCase();
        if (message.includes("expired") || message.includes("otp_expired")) {
          setCodeRejectedAsExpired(true);
          throw new Error("This code expired after 60 seconds. Tap Resend to get a new one.");
        }
        throw verifyError;
      }
      const { data: assurance, error: assuranceError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;
      if (assurance.nextLevel === "aal2" && assurance.currentLevel !== "aal2") {
        const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
        if (factorsError) throw factorsError;
        const totpFactor = factors.totp.find((factor) => factor.status === "verified");
        const phoneFactor = factors.phone.find((factor) => factor.status === "verified");
        const factor = totpFactor ?? phoneFactor;
        if (!factor) {
          throw new Error("This account requires 2-Step Verification, but no verified factor is available. Contact the project owner to restore authenticator access.");
        }
        setMfaFactorId(factor.id);
        setMfaFactorType(totpFactor ? "totp" : "phone");
        setStep("mfa");
      } else {
        setStep("password");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That code could not be verified. Request a new one and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(mfaCode)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId: mfaFactorId });
      if (challengeError) throw challengeError;
      const { error: mfaError } = await supabase.auth.mfa.verify({ factorId: mfaFactorId, challengeId: challenge.id, code: mfaCode });
      if (mfaError) throw mfaError;
      setStep("password");
      setMfaCode("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authenticator verification failed. Check the code and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (missingPasswordRules.length) return setError(`Your password still needs: ${missingPasswordRules.map((rule) => rule.label.toLowerCase()).join(", ")}.`);
    if (password !== confirmPassword) return setError("Passwords do not match.");
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      if (data.user) {
        const { error: profileError } = await supabase.from("profiles").update({ password_last_changed_at: new Date().toISOString() }).eq("id", data.user.id);
        if (profileError) console.warn("Password changed, but profile timestamp could not be saved:", profileError.message);
      }
      setSuccess(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Your password could not be changed. Request a new code and try again.");
    } finally {
      setBusy(false);
    }
  }

  function editCode(index: number, rawValue: string) {
    const digits = rawValue.replace(/\D/g, "").slice(0, 6);
    if (digits.length > 1) {
      const next = Array(6).fill("") as string[];
      digits.split("").forEach((digit, digitIndex) => { next[digitIndex] = digit; });
      setCode(next);
      codeRefs.current[Math.min(digits.length, 5)]?.focus();
      return;
    }
    const next = [...code];
    next[index] = digits;
    setCode(next);
    if (digits && index < 5) codeRefs.current[index + 1]?.focus();
  }

  function handleCodeKey(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key === "Backspace" && !code[index] && index > 0) codeRefs.current[index - 1]?.focus();
    if (event.key === "ArrowLeft" && index > 0) codeRefs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 5) codeRefs.current[index + 1]?.focus();
  }

  return (
    <ResetShell>
      {success ? (
        <div className="py-5 text-center" role="status">
          <div className="mx-auto grid size-16 place-items-center rounded-full bg-neutral-950 text-3xl text-white" aria-hidden="true">✓</div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight">Password changed</h1>
          <p className="mt-2 text-sm leading-6 text-neutral-600">Password changed successfully. Taking you to sign in…</p>
          <Link href="/auth?mode=signin&message=Password%20changed%20successfully" className={`${buttonClass} mt-6`}>Go to login</Link>
        </div>
      ) : (
        <>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">{step === "email" ? "Step 1 of 3" : step === "code" ? "Step 2 of 3" : step === "mfa" ? "Additional security check" : "Step 3 of 3"}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{step === "email" ? "Find your account" : step === "code" ? "We sent you a code" : step === "mfa" ? "Verify your authenticator" : "Choose a new password"}</h1>

          {step === "email" ? (
            <>
              <p className="mt-3 text-sm leading-6 text-neutral-600">Enter the email address associated with your account.</p>
              <form className="mt-7 space-y-5" onSubmit={(event) => void requestCode(event)}>
                <label htmlFor="reset-email" className="block text-sm font-semibold">Email address
                  <input id="reset-email" className={fieldClass} type="email" autoComplete="email" inputMode="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required maxLength={254} />
                </label>
                <button className={buttonClass} type="submit" disabled={busy}>{busy ? "Sending…" : "Next"}</button>
              </form>
            </>
          ) : null}

          {step === "code" ? (
            <>
              <p className="mt-3 text-sm leading-6 text-neutral-600">Check your email to get your confirmation code.</p>
              <p className={`mt-3 text-sm font-semibold ${codeUnavailable ? "text-red-700" : "text-neutral-600"}`} role={codeUnavailable ? "status" : undefined}>
                {codeUnavailable ? "Code expired. Request a new code." : `Code expires in ${formattedExpiry}`}
              </p>
              <form className="mt-7" onSubmit={(event) => void verifyCode(event)}>
                <div className="flex justify-between gap-2" aria-label="6-digit confirmation code">
                  {Array.from({ length: 6 }, (_, index) => (
                    <input key={index} ref={(element) => { codeRefs.current[index] = element; }} aria-label={`Confirmation code digit ${index + 1}`} className="h-12 min-w-0 flex-1 rounded-xl border border-neutral-300 text-center text-xl font-bold text-neutral-950 outline-none focus:border-black focus:ring-2 focus:ring-neutral-200 sm:h-14" type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} pattern="[0-9]*" maxLength={6} value={code[index] ?? ""} onChange={(event) => editCode(index, event.target.value)} onKeyDown={(event) => handleCodeKey(event, index)} />
                  ))}
                </div>
                <button className={`${buttonClass} mt-6`} type="submit" disabled={busy || codeUnavailable || code.some((digit) => !/^\d$/.test(digit))}>{busy ? "Verifying…" : "Verify"}</button>
              </form>
              <p className="mt-5 text-center text-sm text-neutral-600">Didn’t receive code?{" "}
                <button className="font-bold text-neutral-950 underline underline-offset-4 disabled:cursor-not-allowed disabled:text-neutral-400" type="button" onClick={() => void requestCode()} disabled={busy || resendSecondsLeft > 0}>{resendSecondsLeft > 0 ? `Resend Code in ${resendSecondsLeft}s` : "Resend Code"}</button>
              </p>
              <p className="mt-3 break-all text-center text-xs text-neutral-500">If an account exists, we sent a code to {email.trim()}.</p>
            </>
          ) : null}

          {step === "password" ? (
            <>
              <p className="mt-3 text-sm leading-6 text-neutral-600">Match the password requirements below as you type.</p>
              <form className="mt-7 space-y-5" onSubmit={(event) => void changePassword(event)}>
                <label htmlFor="new-password" className="block text-sm font-semibold">New password
                  <input id="new-password" className={fieldClass} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} aria-describedby="password-requirements" />
                </label>
                <ul id="password-requirements" className="-mt-2 space-y-2 text-sm" aria-live="polite">
                  {passwordRules.map((rule) => (
                    <li key={rule.label} className={rule.met ? "flex items-center gap-2 text-emerald-700" : "flex items-center gap-2 text-neutral-500"}>
                      <span className="inline-grid size-5 place-items-center rounded-full border text-xs" aria-hidden="true">{rule.met ? "✓" : "•"}</span>
                      {rule.label}
                    </li>
                  ))}
                </ul>
                {password.length > 0 && missingPasswordRules.some((rule) => rule.label === "At least 6 characters") ? (
                  <p className="-mt-2 text-xs text-neutral-500" aria-live="polite">Add {6 - password.length} more {6 - password.length === 1 ? "character" : "characters"}.</p>
                ) : null}
                <label htmlFor="confirm-password" className="block text-sm font-semibold">Confirm password
                  <input id="confirm-password" className={fieldClass} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={6} aria-describedby={confirmPassword && confirmPassword !== password ? "confirm-password-message" : undefined} />
                </label>
                {confirmPassword ? <p id="confirm-password-message" className={`-mt-3 text-xs ${confirmPassword === password ? "text-emerald-700" : "text-red-700"}`} role="status">{confirmPassword === password ? "Passwords match." : "Passwords do not match."}</p> : null}
                <button className={buttonClass} type="submit" disabled={busy}>{busy ? "Changing password…" : "Change password"}</button>
              </form>
            </>
          ) : null}

          {step === "mfa" ? (
            <>
              <p className="mt-3 text-sm leading-6 text-neutral-600">Your admin account has 2-Step Verification enabled. Enter the current 6-digit {mfaFactorType === "phone" ? "code sent to your phone" : "code from your authenticator app"} to authorize this password change.</p>
              <form className="mt-7 space-y-5" onSubmit={(event) => void verifyMfa(event)}>
                <label htmlFor="admin-mfa-code" className="block text-sm font-semibold">Authenticator code
                  <input id="admin-mfa-code" className={fieldClass} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={mfaCode} onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required />
                </label>
                <button className={buttonClass} type="submit" disabled={busy || mfaCode.length !== 6}>{busy ? "Verifying…" : "Verify and continue"}</button>
              </form>
            </>
          ) : null}

          {error ? <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-700" role="alert">{error}</p> : null}
        </>
      )}
      {!success ? <p className="mt-7 text-center text-sm text-neutral-600"><Link className="font-semibold text-neutral-950 underline underline-offset-4" href="/auth?mode=signin">Back to login</Link></p> : null}
    </ResetShell>
  );
}

export function ResetPasswordForm() {
  return <ForgotPasswordForm />;
}
