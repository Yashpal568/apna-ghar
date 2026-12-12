import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import HelpCenterClient from "./HelpCenterClient";
import { getCanonicalUrl, INDEXABLE_ROBOTS } from "../utils/seo";

export const metadata: Metadata = {
  title: { absolute: "Help & Support Center | Apna Ghar" },
  description: "Find answers about direct-owner listings, 0% brokerage, walkthrough visits, messaging, and account security on Apna Ghar.",
  alternates: {
    canonical: getCanonicalUrl("/help"),
  },
  robots: INDEXABLE_ROBOTS,
};

export default function HelpPage() {
  return (
    <div className="help-page-wrapper">
      <SiteHeader active="home" />
      <main className="page-shell interior-page">
        <div className="breadcrumb">
          <a href="/">Home</a>
          <span>/</span>
          <span>Help &amp; support</span>
        </div>
        <section className="listing-intro">
          <p className="eyebrow">HELP &amp; SUPPORT CENTER</p>
          <h1>How can we help<br /><em>your move today?</em></h1>
          <p>Search answers about buying, renting, posting listings, scheduling walkthroughs, and keeping your account safe.</p>
        </section>
        <HelpCenterClient />
        <SiteFooter />
      </main>
    </div>
  );
}
