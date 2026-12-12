import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import LiveMarketplacePulse from "../components/LiveMarketplacePulse";
import { getCanonicalUrl, INDEXABLE_ROBOTS } from "../utils/seo";

export const metadata: Metadata = {
  title: { absolute: "Real Estate Services & Tools | Apna Ghar" },
  description: "Explore Apna Ghar tools for buying, renting and publishing direct-owner property listings with 0% brokerage.",
  alternates: {
    canonical: getCanonicalUrl("/services"),
  },
  robots: INDEXABLE_ROBOTS,
  openGraph: {
    title: "Real Estate Services & Tools | Apna Ghar",
    description: "Explore Apna Ghar tools for buying, renting and publishing direct-owner property listings with 0% brokerage.",
    url: getCanonicalUrl("/services"),
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Real Estate Services & Tools | Apna Ghar",
    description: "Explore Apna Ghar tools for buying, renting and publishing direct-owner property listings with 0% brokerage.",
  },
};

const services = [
  { number: "01", icon: "⌂", title: "Buy a property", copy: "Explore available listings, compare locations and prices, and negotiate directly with owners at 0% brokerage.", href: "/search?transaction=buy", action: "Explore homes" },
  { number: "02", icon: "↗", title: "Sell or list a property", copy: "Share your property details and photos so buyers and tenants can discover your listing immediately.", href: "/list-property", action: "List your property" },
  { number: "03", icon: "⌑", title: "Rent a home", copy: "Browse homes and apartments for rent, schedule in-person walkthroughs and message owners directly.", href: "/search?transaction=rent", action: "Find rentals" },
  { number: "04", icon: "♡", title: "Save your shortlist", copy: "Keep properties you're interested in together and sync your shortlist across all your devices.", href: "/saved", action: "View saved homes" },
  { number: "05", icon: "📅", title: "Schedule walkthroughs", copy: "Pick a preferred date and time to tour a property and track owner confirmations in real time.", href: "/visits", action: "Manage visits" },
  { number: "06", icon: "💬", title: "Direct messaging & offers", copy: "Chat privately with owners, submit formal offers and keep your negotiation history in one place.", href: "/messages", action: "Open messages" },
];

export default function ServicesPage() {
  return (
    <div className="services-page-wrapper">
      <SiteHeader active="home" />
      <main className="ag-info-page">
        <section className="ag-info-hero ag-info-hero-services">
          <div className="page-shell">
            <span className="ag-home-section-kicker">PROPERTY, MADE MORE STRAIGHTFORWARD</span>
            <h1>One place to explore.<br /><em>More ways to move.</em></h1>
            <p>Whether you&apos;re searching for a home, scheduling a walkthrough or publishing a property, start with the live tools that fit your next step.</p>
            <a className="button button-primary" href="/search">Explore the marketplace ↗</a>
          </div>
        </section>
        <section className="page-shell ag-services-list">
          <div className="ag-info-section-title">
            <span className="ag-home-section-kicker">EXPLORE WHAT YOU CAN DO</span>
            <h2>Tools for every step.</h2>
            <p>Choose a starting point and continue when you&apos;re ready.</p>
          </div>
          <div className="ag-services-grid">
            {services.map((item) => (
              <article className="ag-service-card" key={item.number}>
                <div className="ag-service-top">
                  <span className="ag-service-icon">{item.icon}</span>
                  <span>{item.number}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
                <a href={item.href}>{item.action} <span aria-hidden="true">↗</span></a>
              </article>
            ))}
          </div>
        </section>
        <LiveMarketplacePulse showCategories />
        <section className="page-shell ag-info-cta-wrap">
          <div className="page-shell ag-info-cta">
            <div>
              <h2>Ready to take the next step?</h2>
              <p>Start exploring live properties on Apna Ghar.</p>
            </div>
            <a className="button button-primary" href="/search">Search properties ↗</a>
          </div>
        </section>
        <SiteFooter />
      </main>
    </div>
  );
}
