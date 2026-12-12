"use client";

import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import ThemePicker, {
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  ThemePreference,
  applyThemePreference,
  isThemePreference,
  resolveTheme,
} from "../components/ThemePicker";

type LiveSampleProperty = {
  _id: string;
  slug?: string;
  title: string;
  listingType?: "sale" | "rent";
  priceAmount?: number;
  bedrooms?: number;
  areaValue?: number;
  areaUnit?: string;
  imageUrls?: string[];
  location?: { locality?: string; city?: string; state?: string };
};

const themes = [
  { id: "light", name: "Light", note: "Bright surfaces and familiar contrast" },
  { id: "midnight", name: "Midnight", note: "Low-glare navy for evening browsing" },
  { id: "graphite", name: "Graphite", note: "Neutral charcoal with restrained accents" },
  { id: "forest", name: "Forest", note: "Deep green surfaces and mint highlights" },
  { id: "amoled", name: "AMOLED Black", note: "True-black canvas for OLED screens" },
] as const;

const money = (amount?: number) =>
  typeof amount === "number"
    ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount)
    : "₹78,00,000";

export default function AppearancePage() {
  const [selectedTheme, setSelectedTheme] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<Exclude<ThemePreference, "system">>("light");
  const [liveProperty, setLiveProperty] = useState<LiveSampleProperty | null>(null);

  useEffect(() => {
    const sync = () => {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const pref: ThemePreference = isThemePreference(saved) ? saved : "system";
      setSelectedTheme(pref);
      setResolvedTheme(resolveTheme(pref));
    };

    sync();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onThemeEvent = () => sync();
    media.addEventListener("change", sync);
    window.addEventListener(THEME_CHANGE_EVENT, onThemeEvent);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeEvent);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/properties?limit=1", { headers: { Accept: "application/json" }, signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const list = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : Array.isArray(data?.data) ? data.data : [];
        if (list[0] && list[0]._id) setLiveProperty(list[0] as LiveSampleProperty);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  function selectTheme(next: ThemePreference) {
    applyThemePreference(next);
    setSelectedTheme(next);
    setResolvedTheme(resolveTheme(next));
  }

  const sampleTitle = liveProperty?.title || "Thoughtful spaces, made for living";
  const sampleLocation = liveProperty
    ? [liveProperty.location?.locality, liveProperty.location?.city].filter(Boolean).join(" · ") || "India"
    : "2 BHK apartment · Bengaluru";
  const sampleTag = liveProperty?.listingType === "rent" ? "FOR RENT" : "FOR SALE";
  const samplePrice = liveProperty
    ? `${money(liveProperty.priceAmount)}${liveProperty.listingType === "rent" ? " / mo" : ""}`
    : "₹78,00,000";
  const sampleHref = liveProperty ? `/property/${encodeURIComponent(liveProperty.slug || liveProperty._id)}` : "/search";

  return (
    <div className="appearance-page-wrapper">
      <SiteHeader active="home" />
      <main className="appearance-page">
        <section className="appearance-intro">
          <p className="appearance-eyebrow">MAKE IT YOURS</p>
          <h1>Your Apna Ghar, your look.</h1>
          <p className="appearance-description">
            Choose from five semantic palettes or follow your device preference. Click any theme card below to apply it
            instantly across the entire website — listing photography always stays untinted.
          </p>
          <div className="appearance-control-row">
            <div>
              <strong>
                Active theme: {selectedTheme === "system" ? `System default (${resolvedTheme})` : selectedTheme}
              </strong>
              <span>Saved on this device and synced across all open tabs.</span>
            </div>
            <ThemePicker />
          </div>
        </section>

        <section className="appearance-showcase" aria-labelledby="theme-showcase-title">
          <div className="appearance-section-heading">
            <div>
              <p className="appearance-eyebrow">INTERACTIVE 5-THEME STUDIO</p>
              <h2 id="theme-showcase-title">Same live listing. Five themes.</h2>
              <p>
                {liveProperty
                  ? "Comparing a live property from the Apna Ghar marketplace across all five themes. Click any card to switch immediately."
                  : "Compare the same property card, controls and contrast in every palette. Click any card to switch immediately."}
              </p>
            </div>
          </div>
          <div className="appearance-theme-grid">
            {themes.map((theme) => {
              const isSelected = selectedTheme === theme.id;
              const isEffective = resolvedTheme === theme.id;
              return (
                <article
                  className={`appearance-theme-sample ${isSelected ? "is-selected" : ""}`}
                  data-theme={theme.id}
                  key={theme.id}
                  onClick={() => selectTheme(theme.id)}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      selectTheme(theme.id);
                    }
                  }}
                >
                  <div className="appearance-sample-heading">
                    <span className="appearance-sample-swatch" />
                    <div className="appearance-sample-title-col">
                      <h3>{theme.name}</h3>
                      <p>{theme.note}</p>
                    </div>
                    {isSelected ? (
                      <span className="appearance-active-pill">✓ Active</span>
                    ) : isEffective && selectedTheme === "system" ? (
                      <span className="appearance-active-pill is-system">System</span>
                    ) : (
                      <span className="appearance-apply-hint">Apply</span>
                    )}
                  </div>
                  <div className="appearance-sample-property">
                    {liveProperty?.imageUrls?.[0] ? (
                      <div className="appearance-sample-photo">
                        <img src={liveProperty.imageUrls[0]} alt={sampleTitle} loading="lazy" />
                      </div>
                    ) : (
                      <div className="appearance-sample-art" aria-hidden="true">
                        <span className="appearance-art-sun" />
                        <span className="appearance-art-roof" />
                        <span className="appearance-art-house" />
                        <span className="appearance-art-door" />
                      </div>
                    )}
                    <div className="appearance-sample-property-body">
                      <span className="appearance-sample-tag">{sampleTag}</span>
                      <h4>{sampleTitle}</h4>
                      <p>{sampleLocation}</p>
                      <div className="appearance-sample-property-bottom">
                        <strong>{samplePrice}</strong>
                        <span>0% Brokerage</span>
                      </div>
                    </div>
                  </div>
                  <div className="appearance-sample-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="appearance-sample-primary"
                      onClick={() => selectTheme(theme.id)}
                    >
                      {isSelected ? "Selected theme" : `Use ${theme.name}`}
                    </button>
                    <a className="appearance-sample-secondary" href={sampleHref}>
                      {liveProperty ? "Open listing ↗" : "Explore ↗"}
                    </a>
                  </div>
                  <p className="appearance-sample-footnote">
                    {liveProperty ? "Live marketplace listing · Untinted photography" : "Interactive theme preview"}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section className={`appearance-system-note ${selectedTheme === "system" ? "is-selected" : ""}`}>
          <span className="appearance-system-icon" aria-hidden="true">◐</span>
          <div>
            <h2>Prefer to follow your device?</h2>
            <p>
              System default automatically switches between Light and Midnight whenever your OS light/dark setting changes.
            </p>
          </div>
          <button
            type="button"
            className={`button ${selectedTheme === "system" ? "button-primary" : "button-outline"}`}
            onClick={() => selectTheme("system")}
          >
            {selectedTheme === "system" ? "✓ System default active" : "Use System default"}
          </button>
        </section>
      </main>
      <SiteFooter />
      <style jsx>{`
        .appearance-page { max-width: 1240px; margin: 0 auto; padding: 56px 36px 88px; color: var(--color-text); }
        .appearance-intro { max-width: 760px; margin: 0 auto 58px; text-align: center; }
        .appearance-eyebrow { margin: 0 0 12px; color: var(--color-primary); font-size: 11px; font-weight: 800; letter-spacing: 1.6px; text-transform: uppercase; }
        .appearance-intro h1 { margin: 0; font-size: clamp(32px, 5vw, 52px); letter-spacing: -1.8px; line-height: 1.08; }
        .appearance-description { max-width: 620px; margin: 18px auto 0; color: var(--color-text-secondary); font-size: 15px; line-height: 1.7; }
        .appearance-control-row { display: flex; align-items: center; justify-content: space-between; gap: 20px; max-width: 620px; margin: 32px auto 0; padding: 18px 20px; border: 1px solid var(--color-border); border-radius: 16px; background: var(--color-surface); text-align: left; }
        .appearance-control-row strong, .appearance-control-row span { display: block; }
        .appearance-control-row strong { font-size: 14px; text-transform: capitalize; }
        .appearance-control-row span { margin-top: 4px; color: var(--color-muted); font-size: 12px; line-height: 1.5; }
        .appearance-section-heading { margin-bottom: 24px; }
        .appearance-section-heading h2 { margin: 0; font-size: clamp(24px, 3vw, 34px); letter-spacing: -1px; }
        .appearance-section-heading > div > p:last-child { margin: 10px 0 0; color: var(--color-muted); font-size: 14px; line-height: 1.6; }
        .appearance-theme-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
        .appearance-theme-sample { min-width: 0; padding: 20px; border: 2px solid var(--color-border); border-radius: 20px; background: var(--color-bg); color: var(--color-text); cursor: pointer; transition: transform var(--motion-fast), border-color var(--motion-fast), box-shadow var(--motion-fast); }
        .appearance-theme-sample:hover { transform: translateY(-2px); border-color: var(--color-primary); }
        .appearance-theme-sample.is-selected { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 24%, transparent); }
        .appearance-sample-heading { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
        .appearance-sample-title-col { flex: 1; min-width: 0; }
        .appearance-sample-swatch { width: 32px; height: 32px; flex: 0 0 32px; border: 1px solid var(--color-border); border-radius: 11px; background: var(--color-primary); box-shadow: inset 0 0 0 7px var(--color-surface); }
        .appearance-sample-heading h3 { margin: 0; font-size: 16px; }
        .appearance-sample-heading p { margin: 4px 0 0; color: var(--color-muted); font-size: 12px; line-height: 1.45; }
        .appearance-active-pill { flex-shrink: 0; padding: 5px 10px; border-radius: 999px; background: var(--color-primary); color: var(--color-on-primary); font-size: 11px; font-weight: 700; }
        .appearance-active-pill.is-system { background: var(--color-surface-subtle); color: var(--color-primary); }
        .appearance-apply-hint { flex-shrink: 0; padding: 5px 10px; border-radius: 999px; border: 1px solid var(--color-border); color: var(--color-muted); font-size: 11px; font-weight: 600; }
        .appearance-sample-property { overflow: hidden; border: 1px solid var(--color-border); border-radius: 15px; background: var(--color-surface); }
        .appearance-sample-photo { height: 156px; overflow: hidden; background: var(--color-surface-subtle); }
        .appearance-sample-photo img { width: 100%; height: 100%; object-fit: cover; display: block; filter: none; }
        .appearance-sample-art { position: relative; height: 132px; overflow: hidden; background: color-mix(in srgb, var(--color-primary) 12%, var(--color-surface-subtle)); }
        .appearance-art-sun { position: absolute; top: 18px; right: 28px; width: 30px; height: 30px; border-radius: 50%; background: var(--color-green); opacity: .85; }
        .appearance-art-house { position: absolute; bottom: 0; left: 50%; width: 126px; height: 73px; transform: translateX(-50%); background: var(--color-surface); border: 1px solid var(--color-border); }
        .appearance-art-roof { position: absolute; z-index: 1; left: calc(50% - 77px); bottom: 64px; width: 154px; height: 65px; background: var(--color-primary); clip-path: polygon(50% 0,100% 100%,0 100%); }
        .appearance-art-door { position: absolute; z-index: 2; left: calc(50% - 10px); bottom: 0; width: 20px; height: 38px; border-radius: 4px 4px 0 0; background: var(--color-green); }
        .appearance-sample-property-body { padding: 15px; }
        .appearance-sample-tag { display: inline-block; padding: 5px 9px; border-radius: 20px; background: var(--color-surface-subtle); color: var(--color-primary); font-size: 10px; font-weight: 800; letter-spacing: .5px; }
        .appearance-sample-property h4 { margin: 10px 0 6px; font-size: 15px; line-height: 1.4; }
        .appearance-sample-property-body > p { margin: 0; color: var(--color-muted); font-size: 12px; }
        .appearance-sample-property-bottom { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--color-border); }
        .appearance-sample-property-bottom strong { font-size: 16px; }
        .appearance-sample-property-bottom span { color: var(--color-green); font-size: 11px; font-weight: 800; }
        .appearance-sample-actions { display: flex; gap: 10px; margin-top: 12px; }
        .appearance-sample-actions button, .appearance-sample-actions a { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 16px; border: 1px solid var(--color-border); border-radius: 10px; font-size: 13px; font-weight: 700; text-decoration: none; cursor: pointer; }
        .appearance-sample-primary { background: var(--color-primary); border-color: var(--color-primary) !important; color: var(--color-on-primary); }
        .appearance-sample-secondary { background: var(--color-surface); color: var(--color-text); }
        .appearance-sample-footnote { margin: 12px 0 0; color: var(--color-muted); font-size: 11px; }
        .appearance-system-note { display: flex; align-items: center; gap: 16px; margin-top: 36px; padding: 24px; border: 2px solid var(--color-border); border-radius: 18px; background: var(--color-surface); }
        .appearance-system-note.is-selected { border-color: var(--color-primary); }
        .appearance-system-icon { display: grid; place-items: center; width: 44px; height: 44px; flex: 0 0 44px; border-radius: 14px; background: var(--color-surface-subtle); color: var(--color-primary); font-size: 23px; }
        .appearance-system-note > div { flex: 1; }
        .appearance-system-note h2 { margin: 0 0 6px; font-size: 16px; }
        .appearance-system-note p { margin: 0; color: var(--color-text-secondary); font-size: 13px; line-height: 1.65; }
        @media (max-width: 760px) { .appearance-page { padding: 36px 18px 56px; } .appearance-theme-grid { grid-template-columns: 1fr; } .appearance-control-row { align-items: flex-start; flex-direction: column; } .appearance-system-note { align-items: flex-start; flex-wrap: wrap; padding: 18px; } }
        @media (prefers-reduced-motion: reduce) { .appearance-theme-sample, .appearance-theme-sample * { transition: none !important; } }
      `}</style>
    </div>
  );
}
