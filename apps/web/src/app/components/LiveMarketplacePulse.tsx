"use client";

import { useEffect, useState } from "react";

type LiveCategory = {
  key: string;
  label: string;
  icon?: string;
};

type LiveProperty = {
  _id: string;
  listingType?: "sale" | "rent";
  categoryId?: string;
  location?: { city?: string };
};

export default function LiveMarketplacePulse({ showCategories = false }: { showCategories?: boolean }) {
  const [loading, setLoading] = useState(true);
  const [activeListings, setActiveListings] = useState<number | null>(null);
  const [saleCount, setSaleCount] = useState<number>(0);
  const [rentCount, setRentCount] = useState<number>(0);
  const [cities, setCities] = useState<string[]>([]);
  const [categories, setCategories] = useState<LiveCategory[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPulse() {
      try {
        const [propsRes, catsRes] = await Promise.all([
          fetch("/api/v1/properties?limit=50", { headers: { Accept: "application/json" }, signal: controller.signal }),
          fetch("/api/v1/categories", { headers: { Accept: "application/json" }, signal: controller.signal }),
        ]);

        const propsJson = propsRes.ok ? await propsRes.json().catch(() => null) : null;
        const catsJson = catsRes.ok ? await catsRes.json().catch(() => null) : null;

        if (controller.signal.aborted) return;

        const propList: LiveProperty[] = Array.isArray(propsJson)
          ? propsJson
          : Array.isArray(propsJson?.items)
            ? propsJson.items
            : Array.isArray(propsJson?.data)
              ? propsJson.data
              : [];

        const totalCount =
          typeof propsJson?.total === "number"
            ? propsJson.total
            : typeof propsJson?.pagination?.total === "number"
              ? propsJson.pagination.total
              : propList.length;

        setActiveListings(totalCount);
        setSaleCount(propList.filter((p) => p.listingType !== "rent").length);
        setRentCount(propList.filter((p) => p.listingType === "rent").length);

        const uniqueCities = Array.from(
          new Set(propList.map((p) => p.location?.city?.trim()).filter((c): c is string => Boolean(c)))
        ).slice(0, 8);
        setCities(uniqueCities);

        const catList: LiveCategory[] = Array.isArray(catsJson)
          ? catsJson
          : Array.isArray(catsJson?.categories)
            ? catsJson.categories
            : [];
        setCategories(catList);
      } catch {
        // Keep graceful unavailable state without inventing numbers
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadPulse();
    return () => controller.abort();
  }, []);

  return (
    <section className="page-shell live-pulse-section" aria-label="Live marketplace snapshot">
      <div className="live-pulse-head">
        <div>
          <span className="ag-home-section-kicker">LIVE MARKETPLACE DATA</span>
          <h2>Real-time inventory snapshot</h2>
        </div>
        <span className="live-pulse-badge">
          <span className="live-pulse-dot" aria-hidden="true" />
          {loading ? "Connecting…" : activeListings !== null ? "Live API synced" : "API temporarily offline"}
        </span>
      </div>

      <div className="live-pulse-grid">
        <div className="live-pulse-stat">
          <span>Active listings</span>
          <strong>{loading ? "…" : activeListings !== null ? activeListings.toLocaleString("en-IN") : "—"}</strong>
          <small>Direct owner verified inventory</small>
        </div>
        <div className="live-pulse-stat">
          <span>Properties for sale</span>
          <strong>{loading ? "…" : activeListings !== null ? saleCount.toLocaleString("en-IN") : "—"}</strong>
          <small>0% brokerage fee</small>
        </div>
        <div className="live-pulse-stat">
          <span>Homes for rent</span>
          <strong>{loading ? "…" : activeListings !== null ? rentCount.toLocaleString("en-IN") : "—"}</strong>
          <small>Direct owner conversations</small>
        </div>
        <div className="live-pulse-stat">
          <span>Active categories</span>
          <strong>{loading ? "…" : categories.length > 0 ? categories.length : "—"}</strong>
          <small>API-driven property types</small>
        </div>
      </div>

      {cities.length > 0 && (
        <div className="live-pulse-cities">
          <span>Explore live cities:</span>
          <div className="live-pulse-chip-row">
            {cities.map((city) => (
              <a key={city} className="live-pulse-chip" href={`/search?location=${encodeURIComponent(city)}`}>
                {city} ↗
              </a>
            ))}
          </div>
        </div>
      )}

      {showCategories && categories.length > 0 && (
        <div className="live-pulse-cats">
          <h3>Browse live categories</h3>
          <div className="live-pulse-cat-grid">
            {categories.map((cat) => (
              <a
                key={cat.key}
                href={`/search?type=${encodeURIComponent(cat.key)}`}
                className="live-pulse-cat-card"
              >
                <span aria-hidden="true">{cat.icon || "⌂"}</span>
                <strong>{cat.label}</strong>
                <small>View listings →</small>
              </a>
            ))}
          </div>
        </div>
      )}

      <style jsx>{`
        .live-pulse-section { margin: 36px auto; }
        .live-pulse-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
        .live-pulse-head h2 { margin: 6px 0 0; font-size: clamp(22px, 3vw, 28px); color: var(--color-text); }
        .live-pulse-badge { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px; border: 1px solid var(--color-border); background: var(--color-surface); font-size: 12px; font-weight: 700; color: var(--color-text-secondary); }
        .live-pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--color-green); }
        .live-pulse-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
        .live-pulse-stat { padding: 18px 20px; border-radius: 16px; border: 1px solid var(--color-border); background: var(--color-surface); }
        .live-pulse-stat span { display: block; font-size: 12px; font-weight: 600; color: var(--color-muted); }
        .live-pulse-stat strong { display: block; margin: 8px 0 4px; font-size: 28px; font-weight: 800; color: var(--color-text); }
        .live-pulse-stat small { font-size: 12px; color: var(--color-text-secondary); }
        .live-pulse-cities { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 18px; padding: 14px 18px; border-radius: 14px; border: 1px solid var(--color-border); background: var(--color-surface); }
        .live-pulse-cities > span { font-size: 13px; font-weight: 700; color: var(--color-text-secondary); }
        .live-pulse-chip-row { display: flex; flex-wrap: wrap; gap: 8px; }
        .live-pulse-chip { padding: 6px 12px; border-radius: 999px; background: var(--color-surface-subtle); color: var(--color-primary); font-size: 13px; font-weight: 600; text-decoration: none; }
        .live-pulse-chip:hover { text-decoration: underline; }
        .live-pulse-cats { margin-top: 24px; }
        .live-pulse-cats h3 { margin: 0 0 14px; font-size: 18px; color: var(--color-text); }
        .live-pulse-cat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
        .live-pulse-cat-card { display: flex; flex-direction: column; gap: 6px; padding: 16px; border-radius: 14px; border: 1px solid var(--color-border); background: var(--color-surface); color: var(--color-text); text-decoration: none; transition: border-color var(--motion-fast), transform var(--motion-fast); }
        .live-pulse-cat-card:hover { border-color: var(--color-primary); transform: translateY(-2px); }
        .live-pulse-cat-card span { font-size: 22px; }
        .live-pulse-cat-card strong { font-size: 15px; }
        .live-pulse-cat-card small { font-size: 12px; color: var(--color-primary); font-weight: 600; }
        @media (max-width: 900px) { .live-pulse-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .live-pulse-grid { grid-template-columns: 1fr; } }
      `}</style>
    </section>
  );
}
