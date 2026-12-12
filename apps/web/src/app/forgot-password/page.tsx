import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import ForgotPasswordClient from "./ForgotPasswordClient";
import { NOINDEX_ROBOTS } from "../utils/seo";

export const metadata: Metadata = {
  title: "Reset password | Apna Ghar",
  description: "Recover access to your Apna Ghar account securely via email verification.",
  robots: NOINDEX_ROBOTS,
};

export default function ForgotPasswordPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  return (
    <main className="auth-experience auth-recovery-experience">
      <SiteHeader active="account" />
      <div className="auth-recovery-container">
        <div className="auth-card auth-recovery-card">
          <span className="auth-form-eyebrow">ACCOUNT RECOVERY</span>
          <h2>Let&apos;s get you back in.</h2>
          <p className="auth-muted">
            Enter the email address linked to your account. We&apos;ll send a verification code so you can choose a new password.
          </p>
          <ForgotPasswordClient configured={configured} />
          <p className="auth-switch">
            <a href="/sign-in">← Return to sign in</a>
          </p>
        </div>
      </div>
      <footer className="auth-experience-footer">
        <span>© 2026 Apna Ghar</span>
        <span>Secure account recovery</span>
        <nav>
          <a href="/">Home</a>
          <a href="/search">Explore homes</a>
          <a href="/help">Help &amp; support</a>
        </nav>
      </footer>
    </main>
  );
}