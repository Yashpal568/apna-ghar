import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import LiveMarketplacePulse from "../components/LiveMarketplacePulse";
import { getCanonicalUrl, INDEXABLE_ROBOTS } from "../utils/seo";

export const metadata: Metadata = {
  title: { absolute: "About Apna Ghar | Direct Owner Real Estate Platform" },
  description: "Learn about Apna Ghar, India's direct owner property marketplace offering 0% brokerage and verified property listings.",
  alternates: {
    canonical: getCanonicalUrl("/about"),
  },
  robots: INDEXABLE_ROBOTS,
  openGraph: {
    title: "About Apna Ghar | Direct Owner Real Estate Platform",
    description: "Learn about Apna Ghar, India's direct owner property marketplace offering 0% brokerage and verified property listings.",
    url: getCanonicalUrl("/about"),
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "About Apna Ghar | Direct Owner Real Estate Platform",
    description: "Learn about Apna Ghar, India's direct owner property marketplace offering 0% brokerage and verified property listings.",
  },
};

export default function AboutPage() {
  return (
    <div className="about-page-wrapper">
      <SiteHeader active="home" />
      <main className="ag-info-page">
        <section className="ag-info-hero">
          <div className="page-shell">
            <span className="ag-home-section-kicker">ABOUT APNA GHAR</span>
            <h1>A place to begin<br /><em>your next chapter.</em></h1>
            <p>We&apos;re building a more thoughtful way to discover property — with useful details, a clearer search journey and the freedom to explore at your own pace with 0% brokerage.</p>
            <a className="button button-primary" href="/search">Explore properties ↗</a>
          </div>
        </section>
        <LiveMarketplacePulse />
        <section className="page-shell ag-info-intro">
          <div>
            <span className="ag-home-section-kicker">OUR PURPOSE</span>
            <h2>Property decisions deserve clarity.</h2>
          </div>
          <div>
            <p>Finding a home, renting a space or publishing a property is a meaningful step. Apna Ghar brings discovery, direct messaging, formal offers and walkthrough scheduling together so people can compare available information and decide what to do next with confidence.</p>
            <p>We believe the experience should be straightforward: explore live listings, review the details, save the places that interest you and connect directly with owners when you&apos;re ready.</p>
          </div>
        </section>
        <section className="ag-info-values">
          <div className="page-shell">
            <span className="ag-home-section-kicker">WHAT GUIDES US</span>
            <h2>Built around the people using it.</h2>
            <div className="ag-info-value-grid">
              <article>
                <span>01</span>
                <h3>Clarity first</h3>
                <p>Present property details in a way that is easy to review and compare.</p>
              </article>
              <article>
                <span>02</span>
                <h3>Useful by design</h3>
                <p>Keep search, saved homes, walkthrough scheduling and property publishing straightforward.</p>
              </article>
              <article>
                <span>03</span>
                <h3>Trust through transparency</h3>
                <p>Make it clear that listing information should be checked independently before making commitments.</p>
              </article>
            </div>
          </div>
        </section>
        <section className="page-shell ag-info-cta">
          <div>
            <h2>Your next place could be closer than you think.</h2>
            <p>Start with what matters to you and explore at your own pace.</p>
          </div>
          <a className="button button-primary" href="/search">Find properties ↗</a>
        </section>
        <SiteFooter />
      </main>
    </div>
  );
}
