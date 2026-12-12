import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";

const popularCities = [
  { name: "Mumbai", href: "/mumbai" },
  { name: "Bengaluru", href: "/bengaluru" },
  { name: "Delhi", href: "/delhi" },
  { name: "Hyderabad", href: "/hyderabad" },
  { name: "Pune", href: "/pune" },
  { name: "Amritsar", href: "/amritsar" },
];

export default function NotFound() {
  return (
    <div className="not-found-page-wrapper">
      <SiteHeader active="home" />
      <main className="page-shell interior-page" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <section
          style={{
            maxWidth: 720,
            margin: "0 auto",
            padding: "40px 28px",
            borderRadius: 20,
            border: "1px solid var(--color-border)",
            background: "var(--color-surface)",
            textAlign: "center",
          }}
        >
          <p className="eyebrow">404 · PAGE NOT FOUND</p>
          <h1 style={{ margin: "10px 0 12px", fontSize: "clamp(28px, 4vw, 40px)", color: "var(--color-text)" }}>
            We couldn&apos;t find that page.
          </h1>
          <p style={{ margin: "0 auto 24px", maxWidth: 520, color: "var(--color-text-secondary)", lineHeight: 1.65 }}>
            The listing may have been removed or the link might be outdated. Search active direct-owner properties across India instead.
          </p>

          <form
            action="/search"
            method="GET"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              justifyContent: "center",
              maxWidth: 520,
              margin: "0 auto 24px",
            }}
          >
            <input
              name="location"
              type="search"
              placeholder="Search by city, locality or landmark…"
              aria-label="Search properties by city or locality"
              style={{
                flex: "1 1 240px",
                minHeight: 44,
                padding: "0 14px",
                borderRadius: 12,
                border: "1px solid var(--color-border)",
                background: "var(--color-input)",
                color: "var(--color-text)",
                fontSize: 15,
              }}
            />
            <button type="submit" className="button button-primary">
              Search homes
            </button>
          </form>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginBottom: 26 }}>
            {popularCities.map((city) => (
              <a
                key={city.href}
                href={city.href}
                style={{
                  padding: "6px 12px",
                  borderRadius: 999,
                  background: "var(--color-surface-subtle)",
                  color: "var(--color-primary)",
                  fontSize: 13,
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                {city.name}
              </a>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
            <a className="button button-outline" href="/">
              Back to home
            </a>
            <a className="button button-outline" href="/search">
              Explore all listings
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
