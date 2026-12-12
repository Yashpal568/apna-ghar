"use client";

import { useEffect } from "react";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log sanitized error message for client debugging without exposing secrets
    console.error("Apna Ghar route error:", error?.message || "Unexpected error");
  }, [error]);

  return (
    <div className="error-page-wrapper">
      <SiteHeader active="home" />
      <main className="page-shell interior-page" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <section
          role="alert"
          style={{
            maxWidth: 640,
            margin: "0 auto",
            padding: "40px 28px",
            borderRadius: 20,
            border: "1px solid var(--color-border)",
            background: "var(--color-surface)",
            textAlign: "center",
          }}
        >
          <p className="eyebrow">SOMETHING WENT WRONG</p>
          <h1 style={{ margin: "10px 0 12px", fontSize: "clamp(26px, 4vw, 36px)", color: "var(--color-text)" }}>
            We hit a temporary snag.
          </h1>
          <p style={{ margin: "0 auto 24px", maxWidth: 480, color: "var(--color-text-secondary)", lineHeight: 1.65 }}>
            This page couldn&apos;t finish loading. You can retry immediately or head back to the marketplace.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
            <button type="button" className="button button-primary" onClick={() => reset()}>
              Try again
            </button>
            <a className="button button-outline" href="/">
              Go to home
            </a>
            <a className="button button-outline" href="/help">
              Help &amp; support
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
