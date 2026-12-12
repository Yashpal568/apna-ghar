"use client";

import { useEffect, useMemo, useState } from "react";

type FaqItem = {
  id: string;
  category: "Buying & Search" | "Listing & Owners" | "Visits & Offers" | "Account & Safety";
  question: string;
  answer: string;
  link?: { label: string; href: string };
};

const FAQS: FaqItem[] = [
  {
    id: "zero-brokerage",
    category: "Buying & Search",
    question: "Is Apna Ghar really 0% brokerage?",
    answer:
      "Yes. All users are on the Free tier at launch with payment collection disabled. You connect directly with property owners via private messaging, walkthrough scheduling, and formal offers without paying middleman commission.",
    link: { label: "Explore properties", href: "/search" },
  },
  {
    id: "saved-sync",
    category: "Buying & Search",
    question: "How do Saved Homes sync across my devices?",
    answer:
      "Shortlisted properties are saved locally on your browser immediately. When you sign in, your device shortlist automatically syncs to your account in MongoDB so you can access it from mobile or desktop.",
    link: { label: "Open Saved Homes", href: "/saved" },
  },
  {
    id: "instant-publish",
    category: "Listing & Owners",
    question: "How long does it take for my property listing to go live?",
    answer:
      "Valid listings publish immediately — there is no mandatory manual pre-approval queue. Once your listing passes server validation, it appears in public search right away. Admins only moderate flagged or policy-violating listings.",
    link: { label: "Post a property", href: "/list-property" },
  },
  {
    id: "manage-listings",
    category: "Listing & Owners",
    question: "Can I edit, hide, or delete my listing after publishing?",
    answer:
      "Yes. Open My Listings to edit property details, temporarily hide a listing from public search, restore it anytime, or permanently delete it. You can also view live views, buyer enquiries, and walkthrough requests per listing.",
    link: { label: "Go to My Listings", href: "/my-listings" },
  },
  {
    id: "schedule-visit",
    category: "Visits & Offers",
    question: "How do property walkthrough visits work?",
    answer:
      "Open any property detail page and pick a preferred date and time slot. Owners receive the request in real time on their Visits & Walkthroughs dashboard and inside Messages, where they can confirm or decline the slot.",
    link: { label: "Manage Visits & Walkthroughs", href: "/visits" },
  },
  {
    id: "formal-offers",
    category: "Visits & Offers",
    question: "Are my messages and offers private?",
    answer:
      "Yes. Conversations and formal offer negotiations are strictly scoped to the buyer and property owner participants. Unauthenticated users and non-participants cannot view your threads or attachments.",
    link: { label: "Open Messages", href: "/messages" },
  },
  {
    id: "password-reset",
    category: "Account & Safety",
    question: "I forgot my password — how do I recover my account?",
    answer:
      "Use the Account Recovery page to request a 6-digit email verification code and set a new password immediately.",
    link: { label: "Reset password", href: "/forgot-password" },
  },
  {
    id: "themes",
    category: "Account & Safety",
    question: "How do I change the colour theme?",
    answer:
      "Apna Ghar supports five themes — Light, Midnight, Graphite, Forest, and AMOLED Black — plus System default. Switch anytime from the Appearance button in the header or the Appearance Studio page.",
    link: { label: "Open Appearance Studio", href: "/appearance" },
  },
  {
    id: "report-listing",
    category: "Account & Safety",
    question: "How do I report a suspicious or inaccurate listing?",
    answer:
      "Use the Report Listing action on any property detail page to submit details directly to our moderation queue. Always visit properties in person and verify title documents independently before transferring any deposit.",
    link: { label: "Read Safety Guidelines", href: "/safety" },
  },
];

const CATEGORIES = ["All", "Buying & Search", "Listing & Owners", "Visits & Offers", "Account & Safety"] as const;

export default function HelpCenterClient() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [openId, setOpenId] = useState<string>(FAQS[0].id);
  const [apiStatus, setApiStatus] = useState<"checking" | "operational" | "degraded">("checking");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/health", { cache: "no-store", signal: controller.signal })
      .then((res) => setApiStatus(res.ok ? "operational" : "degraded"))
      .catch(() => {
        if (!controller.signal.aborted) setApiStatus("degraded");
      });
    return () => controller.abort();
  }, []);

  const filteredFaqs = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return FAQS.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!needle) return true;
      return `${item.question} ${item.answer} ${item.category}`.toLowerCase().includes(needle);
    });
  }, [category, query]);

  return (
    <div className="help-center-shell">
      <div className="help-status-strip">
        <div className="help-status-indicator">
          <span className={`help-status-dot is-${apiStatus}`} aria-hidden="true" />
          <strong>
            {apiStatus === "checking"
              ? "Checking live platform status…"
              : apiStatus === "operational"
                ? "All Apna Ghar services operational"
                : "API status check degraded — browsing remains available"}
          </strong>
        </div>
        <a className="text-link" href="/contact">
          Contact support ↗
        </a>
      </div>

      <div className="help-search-panel">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search help articles (e.g. brokerage, visits, password, listing)…"
          aria-label="Search help center"
        />
        <div className="help-category-row" role="group" aria-label="Filter help topics">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`help-cat-pill ${category === cat ? "is-selected" : ""}`}
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="help-faq-list">
        {filteredFaqs.length === 0 ? (
          <div className="help-empty">
            <h3>No matching answers found</h3>
            <p>Try a broader keyword or reach out directly via our Contact &amp; Support page.</p>
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Show all topics
            </button>
          </div>
        ) : (
          filteredFaqs.map((item) => {
            const expanded = openId === item.id;
            return (
              <article className={`help-faq-item ${expanded ? "is-open" : ""}`} key={item.id}>
                <button
                  type="button"
                  className="help-faq-trigger"
                  aria-expanded={expanded}
                  onClick={() => setOpenId(expanded ? "" : item.id)}
                >
                  <div>
                    <span className="help-faq-cat">{item.category}</span>
                    <h3>{item.question}</h3>
                  </div>
                  <span className="help-faq-chevron" aria-hidden="true">
                    {expanded ? "−" : "+"}
                  </span>
                </button>
                {expanded && (
                  <div className="help-faq-body">
                    <p>{item.answer}</p>
                    {item.link && (
                      <a className="text-link" href={item.link.href}>
                        {item.link.label} ↗
                      </a>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      <section className="help-quick-grid" aria-label="Quick support links">
        <a className="help-quick-card" href="/messages">
          <strong>Direct Messages</strong>
          <span>Continue active buyer or owner conversations</span>
        </a>
        <a className="help-quick-card" href="/visits">
          <strong>Visits &amp; Walkthroughs</strong>
          <span>Confirm, track, or cancel property tours</span>
        </a>
        <a className="help-quick-card" href="/safety">
          <strong>Trust &amp; Safety</strong>
          <span>Verification tips before paying any deposit</span>
        </a>
        <a className="help-quick-card" href="/contact">
          <strong>Contact Desk</strong>
          <span>Report an issue or reach our support team</span>
        </a>
      </section>

      <style jsx>{`
        .help-center-shell { display: flex; flex-direction: column; gap: 22px; margin-bottom: 48px; }
        .help-status-strip { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 18px; border-radius: 14px; border: 1px solid var(--color-border); background: var(--color-surface); }
        .help-status-indicator { display: flex; align-items: center; gap: 10px; font-size: 14px; color: var(--color-text); }
        .help-status-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--color-muted); }
        .help-status-dot.is-operational { background: var(--color-green); }
        .help-status-dot.is-degraded { background: #f59e0b; }

        .help-search-panel { display: flex; flex-direction: column; gap: 12px; padding: 20px; border-radius: 18px; border: 1px solid var(--color-border); background: var(--color-surface); }
        .help-search-panel input { min-height: 46px; padding: 0 16px; border-radius: 12px; border: 1px solid var(--color-border); background: var(--color-input); color: var(--color-text); font-size: 15px; width: 100%; }
        .help-category-row { display: flex; flex-wrap: wrap; gap: 8px; }
        .help-cat-pill { min-height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--color-border); background: var(--color-bg); color: var(--color-text-secondary); font-size: 13px; font-weight: 600; cursor: pointer; }
        .help-cat-pill.is-selected { border-color: var(--color-primary); background: var(--color-surface-subtle); color: var(--color-primary); }

        .help-faq-list { display: flex; flex-direction: column; gap: 12px; }
        .help-faq-item { border-radius: 16px; border: 1px solid var(--color-border); background: var(--color-surface); overflow: hidden; }
        .help-faq-item.is-open { border-color: var(--color-primary); }
        .help-faq-trigger { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 20px; background: transparent; border: 0; text-align: left; cursor: pointer; color: var(--color-text); }
        .help-faq-cat { display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: var(--color-primary); margin-bottom: 4px; }
        .help-faq-trigger h3 { margin: 0; font-size: 16px; line-height: 1.4; }
        .help-faq-chevron { flex-shrink: 0; width: 30px; height: 30px; display: grid; place-items: center; border-radius: 8px; background: var(--color-surface-subtle); color: var(--color-primary); font-size: 18px; font-weight: 700; }
        .help-faq-body { padding: 0 20px 20px; border-top: 1px solid var(--color-border); }
        .help-faq-body p { margin: 14px 0 12px; color: var(--color-text-secondary); font-size: 14px; line-height: 1.65; }

        .help-empty { padding: 36px 20px; text-align: center; border-radius: 16px; border: 1px solid var(--color-border); background: var(--color-surface); }
        .help-empty h3 { margin: 0 0 8px; }
        .help-empty p { margin: 0 0 16px; color: var(--color-text-secondary); font-size: 14px; }

        .help-quick-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
        .help-quick-card { display: flex; flex-direction: column; gap: 6px; padding: 18px; border-radius: 16px; border: 1px solid var(--color-border); background: var(--color-surface); color: var(--color-text); text-decoration: none; transition: border-color var(--motion-fast), transform var(--motion-fast); }
        .help-quick-card:hover { border-color: var(--color-primary); transform: translateY(-2px); }
        .help-quick-card strong { font-size: 15px; }
        .help-quick-card span { font-size: 13px; color: var(--color-muted); line-height: 1.5; }

        @media (max-width: 900px) { .help-quick-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 560px) { .help-quick-grid { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
