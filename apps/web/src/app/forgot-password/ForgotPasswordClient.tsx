"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSignIn } from "@clerk/nextjs";

type Step = "request" | "verify" | "done";

function extractClerkError(err: unknown, fallback: string) {
  if (typeof err === "object" && err !== null && "errors" in err) {
    const errors = (err as { errors?: Array<{ longMessage?: string; message?: string }> }).errors;
    if (Array.isArray(errors) && errors[0]) {
      return errors[0].longMessage || errors[0].message || fallback;
    }
  }
  return err instanceof Error ? err.message : fallback;
}

function ClerkRecoveryForm() {
  const router = useRouter();
  const { isLoaded, signIn, setActive } = useSignIn();
  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function requestResetCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (!isLoaded || !signIn) return;
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Please enter your registered email address.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: trimmed,
      });
      setStep("verify");
      setCooldown(45);
      setNotice(`We sent a 6-digit verification code to ${trimmed}.`);
    } catch (err) {
      setError(extractClerkError(err, "We could not start password recovery for this email. Check the address and try again."));
    } finally {
      setBusy(false);
    }
  }

  async function completeReset(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoaded || !signIn) return;
    if (code.trim().length < 6) {
      setError("Enter the 6-digit verification code from your email.");
      return;
    }
    if (password.length < 8) {
      setError("Choose a new password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter them.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code: code.trim(),
        password,
      });

      if (result.status === "complete" && result.createdSessionId) {
        await setActive({ session: result.createdSessionId });
        setStep("done");
        setNotice("Your password has been updated and you are now signed in.");
      } else {
        setError("Additional verification is required. Please sign in from the sign-in screen.");
      }
    } catch (err) {
      setError(extractClerkError(err, "Invalid or expired code, or password did not meet security requirements."));
    } finally {
      setBusy(false);
    }
  }

  if (step === "done") {
    return (
      <div className="auth-form">
        <div className="recovery-success-box" role="status">
          <strong>Password updated</strong>
          <p>{notice || "Your password has been reset and your session is active."}</p>
        </div>
        <button className="button button-primary button-full" type="button" onClick={() => router.push("/profile")}>
          Go to my profile
        </button>
        <a className="button button-outline button-full" href="/search">
          Explore properties
        </a>
      </div>
    );
  }

  if (step === "verify") {
    return (
      <form className="auth-form" onSubmit={completeReset}>
        {notice && <p className="recovery-banner is-info" role="status">{notice}</p>}
        {error && <p className="recovery-banner is-error" role="alert">{error}</p>}

        <label htmlFor="reset-code">6-digit verification code</label>
        <input
          id="reset-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="Enter code from email"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
        />

        <label htmlFor="new-password">New password</label>
        <div className="recovery-password-wrap">
          <input
            id="new-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
          <button
            type="button"
            className="recovery-toggle-btn"
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <label htmlFor="confirm-password">Confirm new password</label>
        <input
          id="confirm-password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          minLength={8}
          required
        />

        <button className="button button-primary button-full" type="submit" disabled={busy || !isLoaded}>
          {busy ? "Updating password…" : "Reset password & sign in"}
        </button>

        <div className="recovery-secondary-row">
          <button
            type="button"
            className="text-link"
            disabled={busy || cooldown > 0}
            onClick={() => void requestResetCode()}
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend verification code"}
          </button>
          <button
            type="button"
            className="text-link"
            disabled={busy}
            onClick={() => {
              setStep("request");
              setError("");
              setNotice("");
            }}
          >
            Change email
          </button>
        </div>
      </form>
    );
  }

  return (
    <form className="auth-form" onSubmit={requestResetCode}>
      {error && <p className="recovery-banner is-error" role="alert">{error}</p>}
      <label htmlFor="email">Email address</label>
      <input
        id="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <button className="button button-primary button-full" type="submit" disabled={busy || !isLoaded}>
        {busy ? "Sending code…" : "Send verification code"}
      </button>
      <p className="auth-notice">
        We&apos;ll email a one-time security code to verify your identity before setting a new password.
      </p>
    </form>
  );
}

export default function ForgotPasswordClient({ configured }: { configured: boolean }) {
  return (
    <>
      {configured ? (
        <ClerkRecoveryForm />
      ) : (
        <div className="auth-config-notice">
          <h3>Authentication setup required</h3>
          <p>
            Configure Clerk environment keys to enable live email verification and password reset in this deployment.
          </p>
        </div>
      )}
      <style jsx global>{`
        .recovery-banner { margin: 0 0 8px; padding: 12px 14px; border-radius: 10px; font-size: 13px; line-height: 1.5; font-weight: 600; }
        .recovery-banner.is-info { background: var(--color-surface-subtle); color: var(--color-primary); border: 1px solid var(--color-border); }
        .recovery-banner.is-error { background: color-mix(in srgb, #ef4444 12%, var(--color-surface)); color: var(--color-text); border: 1px solid color-mix(in srgb, #ef4444 40%, var(--color-border)); }
        .recovery-password-wrap { display: flex; gap: 8px; align-items: stretch; }
        .recovery-password-wrap input { flex: 1; min-width: 0; }
        .recovery-toggle-btn { min-height: 44px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--color-border); background: var(--color-surface); color: var(--color-text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; }
        .recovery-secondary-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; margin-top: 4px; }
        .recovery-secondary-row button { background: transparent; border: 0; padding: 4px 0; cursor: pointer; font-size: 13px; }
        .recovery-success-box { padding: 16px; border-radius: 12px; background: color-mix(in srgb, var(--color-green) 14%, var(--color-surface)); border: 1px solid color-mix(in srgb, var(--color-green) 40%, var(--color-border)); }
        .recovery-success-box strong { display: block; margin-bottom: 4px; color: var(--color-text); }
        .recovery-success-box p { margin: 0; font-size: 13px; color: var(--color-text-secondary); }
      `}</style>
    </>
  );
}
