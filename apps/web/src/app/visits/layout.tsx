import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "../utils/seo";

export const metadata: Metadata = {
  title: "Visits & Walkthroughs | Apna Ghar",
  description: "Manage your scheduled property visits and respond to incoming buyer walkthrough requests in real time.",
  robots: NOINDEX_ROBOTS,
};

export default function VisitsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
