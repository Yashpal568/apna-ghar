import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

export type TrustSection = {
  id: string;
  number: string;
  heading: string;
  summary: string;
  points?: string[];
  callout?: {
    label: string;
    text: string;
    tone?: "blue" | "emerald" | "amber";
  };
};

export type TrustHighlight = {
  icon: string;
  title: string;
  detail: string;
};

export type TrustPageConfig = {
  slug: string;
  eyebrow: string;
  title: string;
  intro: string;
  updatedLabel: string;
  jurisdictionLabel: string;
  readingTime: string;
  canonicalPath: string;
  highlights: TrustHighlight[];
  sections: TrustSection[];
  ctaPrimary: { label: string; href: string };
  ctaSecondary: { label: string; href: string };
};

const TRUST_NAV = [
  { slug: "privacy", label: "Privacy Policy", href: "/privacy" },
  { slug: "terms", label: "Terms of Use", href: "/terms" },
  { slug: "guidelines", label: "Community Guidelines", href: "/guidelines" },
  { slug: "safety", label: "Trust & Safety", href: "/safety" },
  { slug: "contact", label: "Contact & Support", href: "/contact" },
];

export default function TrustLegalLayout({
  page,
  breadcrumbSchema,
}: {
  page: TrustPageConfig;
  breadcrumbSchema: Record<string, unknown>;
}) {
  return (
    <div className="agh-trust-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <SiteHeader active="home" />

      <main className="agh-trust-shell">
        <nav className="agh-trust-breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/help">Trust &amp; Legal</a>
          <span aria-hidden="true">/</span>
          <span>{page.eyebrow}</span>
        </nav>

        {/* HERO CARD */}
        <header className="agh-trust-hero">
          <div className="agh-trust-hero-meta">
            <span className="agh-trust-pill">{page.eyebrow}</span>
            <span className="agh-trust-meta-chip">{page.updatedLabel}</span>
            <span className="agh-trust-meta-chip">{page.jurisdictionLabel}</span>
            <span className="agh-trust-meta-chip">{page.readingTime}</span>
          </div>
          <h1>{page.title}</h1>
          <p className="agh-trust-intro">{page.intro}</p>

          <div className="agh-trust-highlights">
            {page.highlights.map((item) => (
              <div className="agh-trust-highlight-card" key={item.title}>
                <span className="agh-trust-highlight-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </header>

        {/* TWO-COLUMN EDITORIAL BODY */}
        <div className="agh-trust-grid">
          {/* STICKY SIDEBAR */}
          <aside className="agh-trust-sidebar" aria-label="Document navigation">
            <div className="agh-trust-side-card">
              <span className="agh-trust-side-label">ON THIS PAGE</span>
              <nav className="agh-trust-toc">
                {page.sections.map((section) => (
                  <a key={section.id} href={`#${section.id}`}>
                    <span>{section.number}</span>
                    <b>{section.heading}</b>
                  </a>
                ))}
              </nav>
            </div>

            <div className="agh-trust-side-card">
              <span className="agh-trust-side-label">TRUST &amp; LEGAL HUB</span>
              <nav className="agh-trust-hub-nav">
                {TRUST_NAV.map((item) => (
                  <a
                    key={item.slug}
                    href={item.href}
                    className={item.slug === page.slug ? "is-active" : ""}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>

            <div className="agh-trust-side-card agh-trust-help-card">
              <span className="agh-trust-side-label">NEED ASSISTANCE?</span>
              <strong>Talk to Apna Ghar Support</strong>
              <p>
                Check live platform status, FAQs, or report a suspicious listing directly through our Help Centre.
              </p>
              <a href="/help" className="agh-trust-side-btn">
                Open Help Centre ↗
              </a>
            </div>
          </aside>

          {/* MAIN CLAUSES */}
          <article className="agh-trust-article">
            {page.sections.map((section) => (
              <section
                className="agh-trust-section"
                id={section.id}
                key={section.id}
              >
                <div className="agh-trust-section-head">
                  <span className="agh-trust-section-num">{section.number}</span>
                  <h2>{section.heading}</h2>
                </div>
                <p className="agh-trust-section-summary">{section.summary}</p>
                {section.points && section.points.length > 0 && (
                  <ul className="agh-trust-points">
                    {section.points.map((point) => (
                      <li key={point}>
                        <span aria-hidden="true">✓</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {section.callout && (
                  <div
                    className={`agh-trust-callout is-${section.callout.tone || "blue"}`}
                  >
                    <strong>{section.callout.label}</strong>
                    <p>{section.callout.text}</p>
                  </div>
                )}
              </section>
            ))}

            {/* BOTTOM CTA BANNER */}
            <section className="agh-trust-bottom-cta">
              <div>
                <span className="agh-trust-pill">0% BROKERAGE MARKETPLACE</span>
                <h3>Ready to continue your property journey?</h3>
                <p>
                  Browse verified direct-owner listings across India or manage your enquiries and scheduled visits from your account.
                </p>
              </div>
              <div className="agh-trust-cta-actions">
                <a href={page.ctaPrimary.href} className="agh-trust-btn-primary">
                  {page.ctaPrimary.label}
                </a>
                <a href={page.ctaSecondary.href} className="agh-trust-btn-secondary">
                  {page.ctaSecondary.label}
                </a>
              </div>
            </section>
          </article>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
