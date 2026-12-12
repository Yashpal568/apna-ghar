import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PropertySearchResults from "../components/PropertySearchResults";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import TrustLegalLayout, { type TrustPageConfig } from "../components/TrustLegalLayout";
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  INDEXABLE_ROBOTS,
  getCanonicalUrl,
  generateBreadcrumbSchema,
} from "../utils/seo";

export const dynamic = "force-dynamic";

type DynamicPageProps = {
  params: Promise<{ slug?: string }> | { slug?: string };
};

const INFO_PAGES: Record<string, TrustPageConfig> = {
  privacy: {
    slug: "privacy",
    eyebrow: "PRIVACY POLICY",
    title: "Your privacy is built into every interaction.",
    intro:
      "Apna Ghar is designed around data minimization, authenticated account security, and strictly private peer-to-peer property conversations. This policy explains what information we collect, how we safeguard it, and the control you retain at every step.",
    updatedLabel: "Last updated: December 2026",
    jurisdictionLabel: "India · DPDP Aligned",
    readingTime: "4 min read",
    canonicalPath: "/privacy",
    highlights: [
      {
        icon: "🔒",
        title: "Clerk-Verified Identity",
        detail: "Passwords and session tokens are protected by Clerk enterprise authentication — never stored in plain text.",
      },
      {
        icon: "💬",
        title: "Private Owner Chats",
        detail: "Offers, visit schedules, and floorplan attachments stay strictly between conversation participants.",
      },
      {
        icon: "🚫",
        title: "Zero Broker Lead Selling",
        detail: "We never sell, rent, or auction your phone number or search history to third-party brokers or call centres.",
      },
    ],
    sections: [
      {
        id: "information-we-collect",
        number: "01",
        heading: "Information We Collect",
        summary:
          "We collect only the information required to operate a safe, verified direct-owner property marketplace and deliver real-time search, messaging, and visit scheduling.",
        points: [
          "Account & identity details provided through Clerk authentication (name, primary email address, profile photo, and session metadata).",
          "Optional profile preferences you choose to save (preferred city, phone number, and buyer/owner bio).",
          "Property listing records you publish (title, price, specifications, locality, photos, and optional public contact details).",
          "Direct conversation messages, structured price offers, and scheduled property visit records stored securely in MongoDB Atlas.",
        ],
      },
      {
        id: "how-we-use-data",
        number: "02",
        heading: "How We Use Your Information",
        summary:
          "Every data point powers a concrete user-facing capability — never hidden advertising profiles or cold-call brokerage lists.",
        points: [
          "Display accurate, live property listings and connect interested buyers or tenants directly with verified property owners.",
          "Enable real-time conversations, offer responses, saved shortlists, and visit request status updates.",
          "Enforce platform safety controls, rate limits, moderation queues, and immutable admin audit trails against spam or fraud.",
          "Provide responsive technical support when you reach out through Help Centre or account recovery.",
        ],
      },
      {
        id: "contact-visibility",
        number: "03",
        heading: "Contact Number & Media Privacy",
        summary:
          "You control what contact details appear publicly on your listings and who can view private transaction documents.",
        points: [
          "Your email address is never exposed publicly on property listing pages.",
          "Phone numbers are displayed on a listing only when an owner explicitly enters a contact number during listing creation.",
          "Private attachments shared inside Messages (agreements, floorplans, IDs) use authenticated access checks so only authorized participants can view them.",
        ],
        callout: {
          label: "Zero Cold-Call Promise",
          text: "Apna Ghar does not syndicate your phone number to broker aggregators or telemarketing networks.",
          tone: "emerald",
        },
      },
      {
        id: "cookies-local-storage",
        number: "04",
        heading: "Cookies & Device Preferences",
        summary:
          "We use essential cookies and lightweight local browser storage solely to keep your session secure and preserve your UI preferences.",
        points: [
          "Essential Clerk authentication cookies maintain signed-in sessions across protected routes (/messages, /visits, /my-listings, /list-property).",
          "Local storage remembers your selected 5-theme appearance (Light, Midnight, Graphite, Forest, AMOLED, or System) and guest Saved Homes shortlist.",
        ],
      },
      {
        id: "data-retention-rights",
        number: "05",
        heading: "Your Rights, Retention & Deletion",
        summary:
          "You remain in control of your personal records and published listings at all times.",
        points: [
          "Edit or hide your active property listings anytime from My Listings (/my-listings).",
          "Update your display name, city, and notification preferences directly in Profile (/profile).",
          "Request account deletion or a copy of your stored records by contacting our support desk via Help Centre (/help).",
        ],
      },
    ],
    ctaPrimary: { label: "Explore Verified Properties ↗", href: "/search" },
    ctaSecondary: { label: "Manage Your Profile", href: "/profile" },
  },

  terms: {
    slug: "terms",
    eyebrow: "TERMS OF USE",
    title: "Clear, fair terms built for direct property deals.",
    intro:
      "By accessing or using Apna Ghar, you agree to these Terms of Use. They establish a transparent, zero-brokerage marketplace where verified owners and home seekers connect directly with mutual accountability.",
    updatedLabel: "Last updated: December 2026",
    jurisdictionLabel: "Governing Law: India",
    readingTime: "5 min read",
    canonicalPath: "/terms",
    highlights: [
      {
        icon: "₹0",
        title: "Strict 0% Brokerage",
        detail: "Apna Ghar charges zero commission on direct owner-to-buyer or owner-to-tenant transactions.",
      },
      {
        icon: "✓",
        title: "Direct Owner Listings",
        detail: "Properties must be published by genuine owners or legally authorized representatives with truthful details.",
      },
      {
        icon: "⚖️",
        title: "Independent Due Diligence",
        detail: "Buyers and tenants verify physical property condition and legal title independently before executing agreements.",
      },
    ],
    sections: [
      {
        id: "platform-role",
        number: "01",
        heading: "Marketplace Role & Eligibility",
        summary:
          "Apna Ghar is an online real-estate discovery and communication platform connecting property owners directly with prospective buyers and tenants.",
        points: [
          "You must be at least 18 years old and legally capable of entering into binding contracts under Indian law to publish listings or negotiate deals.",
          "Apna Ghar is not a real-estate broker, escrow agent, legal advisor, or party to any sale deed, lease, or deposit agreement.",
          "All negotiations, site visits, pricing agreements, and legal registrations occur directly between the listing owner and seeker.",
        ],
      },
      {
        id: "zero-brokerage-policy",
        number: "02",
        heading: "Zero-Brokerage Commitment",
        summary:
          "Our core marketplace promise is eliminating middleman brokerage markups across residential and commercial discovery.",
        points: [
          "Brokers, commission agents, and third-party lead harvesters are prohibited from posing as direct property owners.",
          "Listings requesting brokerage fees, hidden visitation charges, or commission percentages are subject to immediate removal.",
        ],
        callout: {
          label: "Enforcement Notice",
          text: "Accounts repeatedly posting brokered inventory or soliciting commission fees may be permanently suspended with full audit logging.",
          tone: "amber",
        },
      },
      {
        id: "listing-standards",
        number: "03",
        heading: "Listing Accuracy & Owner Responsibilities",
        summary:
          "Owners are solely responsible for the accuracy, legality, and currency of every listing they publish.",
        points: [
          "Provide accurate pricing, carpet/built-up area, bedroom/bathroom counts, locality, and furnishing status.",
          "Upload only authentic photographs or media you own or have permission to publish.",
          "Promptly hide or mark listings unavailable once a property is sold or leased.",
        ],
      },
      {
        id: "due-diligence",
        number: "04",
        heading: "Verification & Independent Due Diligence",
        summary:
          "While Apna Ghar enforces authenticated accounts and moderation workflows, online listings are not a substitute for legal verification.",
        points: [
          "Always inspect the physical property in person before paying any booking amount or security deposit.",
          "Independently verify ownership title deeds, encumbrance certificates, RERA registration (where applicable), and society NOCs.",
          "Execute written sale agreements or registered rent agreements before transferring funds.",
        ],
      },
      {
        id: "moderation-suspension",
        number: "05",
        heading: "Moderation, Safety Reports & Account Action",
        summary:
          "To protect community trust, Apna Ghar reserves the right to review reported listings and enforce platform rules.",
        points: [
          "Any user may flag misleading, duplicate, inappropriate, or fraudulent listings using the Safety Report flow.",
          "Administrators may hide, remove, or suspend accounts that violate these Terms or pose safety risks, with all interventions logged in our audit trail.",
        ],
      },
    ],
    ctaPrimary: { label: "Browse Live Properties ↗", href: "/search" },
    ctaSecondary: { label: "Read Community Guidelines", href: "/guidelines" },
  },

  guidelines: {
    slug: "guidelines",
    eyebrow: "COMMUNITY GUIDELINES",
    title: "Community Guidelines & Trust Framework",
    intro:
      "Apna Ghar thrives when homeowners, buyers, and tenants interact with honesty, clarity, and mutual respect. These standards define how our community lists properties, negotiates offers, and conducts safe visits.",
    updatedLabel: "Last updated: December 2026",
    jurisdictionLabel: "Applies to All Members",
    readingTime: "4 min read",
    canonicalPath: "/guidelines",
    highlights: [
      {
        icon: "🏡",
        title: "Honest Representation",
        detail: "Every listing must accurately represent physical condition, area, pricing, and legal availability.",
      },
      {
        icon: "🤝",
        title: "Respectful Negotiation",
        detail: "Direct conversations and offers must stay professional, courteous, and free from harassment.",
      },
      {
        icon: "🛡️",
        title: "Zero Tolerance for Scams",
        detail: "Fake listings, advance-fee fraud, or impersonation result in immediate account removal.",
      },
    ],
    sections: [
      {
        id: "honest-representation",
        number: "01",
        heading: "Honest & Accurate Property Representation",
        summary:
          "Clear, truthful listings save everyone time and build immediate confidence between owners and seekers.",
        points: [
          "Use real, recent photos of the actual property — avoid misleading stock renders unless clearly disclosed for under-construction units.",
          "State the genuine asking price or monthly rent transparently without hidden maintenance surprises.",
          "Accurately specify carpet/super built-up area, furnishing level, floor details, and locality.",
        ],
      },
      {
        id: "direct-communication",
        number: "02",
        heading: "Direct & Respectful Communication",
        summary:
          "Direct owner-to-seeker messaging eliminates middleman distortion — keep every conversation constructive.",
        points: [
          "Use Apna Ghar Messages (/messages) to ask clear questions, submit realistic offers, and confirm visit timings.",
          "Abusive language, discriminatory remarks, spam links, or repeated unsolicited messages are strictly prohibited.",
          "Respect owner response times and notify promptly if you need to reschedule or cancel a confirmed property visit.",
        ],
      },
      {
        id: "no-broker-solicitation",
        number: "03",
        heading: "No Broker Poaching or Third-Party Solicitation",
        summary:
          "Apna Ghar is built to protect owners from unsolicited broker calls and protect buyers from commission markups.",
        points: [
          "Do not contact owners on Apna Ghar to pitch brokerage services, paid lead packages, or competing portals.",
          "Do not scrape or republish owner phone numbers or property photos without explicit written consent.",
        ],
        callout: {
          label: "Keep It Direct",
          text: "If someone contacts you demanding a brokerage fee on an Apna Ghar listing, flag the listing or contact Trust & Safety immediately.",
          tone: "blue",
        },
      },
      {
        id: "safe-site-visits",
        number: "04",
        heading: "Site Visit Etiquette & Transparency",
        summary:
          "Use Apna Ghar Visits (/visits) to keep visit dates, times, and confirmation statuses documented in one place.",
        points: [
          "Schedule visits during daylight hours and confirm attendance before travelling.",
          "Owners should ensure the property is accessible and safe to inspect at the agreed slot.",
          "Never demand or pay a 'gate pass' or 'visit fee' just to inspect a residential property.",
        ],
      },
      {
        id: "reporting-enforcement",
        number: "05",
        heading: "Reporting Violations & Fair Enforcement",
        summary:
          "Every member helps keep the marketplace clean and dependable.",
        points: [
          "Report inaccurate pricing, duplicate posts, or suspicious conduct directly from any property page.",
          "Our moderation team reviews open reports promptly and takes proportional action — from listing edits to permanent suspension.",
        ],
      },
    ],
    ctaPrimary: { label: "Explore Verified Properties ↗", href: "/search" },
    ctaSecondary: { label: "Read Trust & Safety Guide", href: "/safety" },
  },

  safety: {
    slug: "safety",
    eyebrow: "TRUST & SAFETY",
    title: "Take your time. Verify every detail safely.",
    intro:
      "Buying or renting a home is a major milestone. Follow this practical verification and fraud-prevention checklist to inspect properties, verify ownership, and close deals directly with complete peace of mind.",
    updatedLabel: "Last updated: December 2026",
    jurisdictionLabel: "Buyer & Owner Safety Guide",
    readingTime: "4 min read",
    canonicalPath: "/safety",
    highlights: [
      {
        icon: "💳",
        title: "Never Pay Before Visiting",
        detail: "Never transfer token money, deposits, or 'visiting charges' before physically inspecting the property.",
      },
      {
        icon: "📄",
        title: "Verify Ownership Papers",
        detail: "Check title deed, latest electricity/property tax bill, society NOC, and RERA registration.",
      },
      {
        icon: "🔐",
        title: "Protect OTPs & Banking",
        detail: "Apna Ghar will never ask for your UPI PIN, bank OTP, or account password over call or chat.",
      },
    ],
    sections: [
      {
        id: "before-you-pay",
        number: "01",
        heading: "Before You Pay Any Deposit or Token",
        summary:
          "Genuine property owners welcome physical visits and transparent documentation — pressure to pay urgently is the #1 scam signal.",
        points: [
          "Always visit the property in person (or via a trusted family member) before sending any booking amount.",
          "Insist on a written receipt and signed agreement specifying exact refund terms before transferring token money.",
          "Avoid paying cash to unverified third parties; prefer traceable bank transfers directly to the verified owner's account.",
        ],
        callout: {
          label: "Red Flag Alert",
          text: "Walk away immediately if someone claims to be 'out of station' and asks for an advance 'gate pass', 'security card', or 'refundable visit fee' via QR code.",
          tone: "amber",
        },
      },
      {
        id: "document-checklist",
        number: "02",
        heading: "Property & Ownership Verification Checklist",
        summary:
          "Confirm legal clarity early so there are zero surprises at registration or move-in.",
        points: [
          "Match the owner's government ID with the registered Sale Deed, Registry, or latest Municipal Property Tax / Electricity Bill.",
          "For apartments or gated plots, verify Society NOC, occupancy certificate (OC), and RERA registration number.",
          "For rentals, confirm clear clauses on lock-in period, notice period, maintenance charges, and security deposit refund timeline.",
        ],
      },
      {
        id: "account-security",
        number: "03",
        heading: "Keep Your Apna Ghar Account Secure",
        summary:
          "Keep your negotiations and personal credentials safe inside authenticated channels.",
        points: [
          "Never share Clerk sign-in codes, email OTPs, passwords, or Aadhaar/PAN copies with unverified callers.",
          "Use Apna Ghar Messages (/messages) so your offers, visit confirmations, and agreements have a reliable written record.",
        ],
      },
      {
        id: "safe-visits",
        number: "04",
        heading: "Safe Physical Property Visits",
        summary:
          "Simple habits make in-person inspections comfortable for both owners and seekers.",
        points: [
          "Schedule visits during daytime hours and share the property address with a friend or family member.",
          "Confirm the visit slot inside Apna Ghar Visits (/visits) so both parties have documented timing.",
        ],
      },
      {
        id: "how-to-report",
        number: "05",
        heading: "How to Report a Suspicious Listing",
        summary:
          "If something feels off, flag it immediately so our moderation team can investigate.",
        points: [
          "Use the Report option on any property listing page to log scams, misleading info, or duplicate posts.",
          "Reach our Trust & Safety support desk anytime via Contact & Support (/contact) or Help Centre (/help).",
        ],
      },
    ],
    ctaPrimary: { label: "Visit Help Centre ↗", href: "/help" },
    ctaSecondary: { label: "Explore Verified Homes", href: "/search" },
  },

  contact: {
    slug: "contact",
    eyebrow: "CONTACT & SUPPORT",
    title: "We're here to help you move forward with confidence.",
    intro:
      "Have a question about posting a listing, managing visits, reporting a suspicious property, or recovering your account? Choose the fastest direct support channel below.",
    updatedLabel: "Support Hours: Mon–Sat, 9 AM – 8 PM IST",
    jurisdictionLabel: "Direct Support Desk",
    readingTime: "2 min read",
    canonicalPath: "/contact",
    highlights: [
      {
        icon: "💬",
        title: "In-App Messages",
        detail: "Signed-in members can manage active owner conversations and offers directly inside /messages.",
      },
      {
        icon: "🛠️",
        title: "Live Help Centre",
        detail: "Check real-time API operational status and instant answers to common buyer & owner questions.",
      },
      {
        icon: "⚡",
        title: "24-Hour Response SLA",
        detail: "Safety reports, listing moderation requests, and account issues are reviewed within 1 business day.",
      },
    ],
    sections: [
      {
        id: "direct-channels",
        number: "01",
        heading: "Fastest Support Channels",
        summary:
          "Use the dedicated self-serve and direct-messaging tools built into Apna Ghar for the quickest resolution.",
        points: [
          "Help Centre & Live System Status (/help): Searchable FAQs covering listings, visits, saved homes, and account recovery.",
          "Direct Owner Messaging (/messages): Contact property owners, negotiate offers, and confirm site visits directly.",
          "Owner Listing Dashboard (/my-listings): Publish, edit, hide, or check enquiry and visit counts on your active properties.",
          "Account Recovery (/forgot-password): Reset your password securely via Clerk email verification code.",
        ],
      },
      {
        id: "safety-escalations",
        number: "02",
        heading: "Report Listing Violations & Fraud",
        summary:
          "Trust & Safety reports receive top priority from our moderation team.",
        points: [
          "Include the property URL or slug, a brief description of the issue (broker fee demand, fake photos, wrong price), and any relevant context.",
          "All safety reports are tracked in our moderation queue and resolved with documented audit actions.",
        ],
        callout: {
          label: "Need Immediate Help with a Listing?",
          text: "Open the Help Centre (/help) to verify live service health or flag a property directly from its detail page.",
          tone: "emerald",
        },
      },
      {
        id: "feedback-partnerships",
        number: "03",
        heading: "Product Feedback & City Expansion",
        summary:
          "Want to see more verified direct-owner inventory in your neighbourhood or suggest a new feature?",
        points: [
          "Apna Ghar continuously expands across Tier-1, Tier-2, and emerging Indian real-estate corridors.",
          "Owners can list residential flats, independent houses, plots, commercial spaces, and PGs free at /list-property.",
        ],
      },
    ],
    ctaPrimary: { label: "Open Help Centre ↗", href: "/help" },
    ctaSecondary: { label: "Post a Property Free", href: "/list-property" },
  },
};

const CITY_LANDINGS: Record<
  string,
  {
    name: string;
    title: string;
    eyebrow: string;
    intro: string;
    canonicalPath: string;
    hubs: string[];
  }
> = {
  mumbai: {
    name: "Mumbai",
    title: "Properties for Sale & Rent in Mumbai | Direct Owner Flats & Homes",
    eyebrow: "MUMBAI REAL ESTATE",
    intro: "Explore verified direct owner properties across Mumbai Metropolitan without agent commissions. Compare ready-to-move flats in Andheri, Bandra, Powai, Thane and Navi Mumbai.",
    canonicalPath: "/mumbai",
    hubs: ["Andheri", "Bandra West", "Powai", "Thane West", "Navi Mumbai"],
  },
  bengaluru: {
    name: "Bengaluru",
    title: "Properties for Sale & Rent in Bengaluru | Tech Corridor Homes",
    eyebrow: "BENGALURU REAL ESTATE",
    intro: "Browse modern apartments, gated villas and plots in Bengaluru directly from owners. Discover prime listings near Whitefield, Sarjapur Road, Electronic City, and HSR Layout.",
    canonicalPath: "/bengaluru",
    hubs: ["Whitefield", "Sarjapur Road", "HSR Layout", "Electronic City", "Indiranagar"],
  },
  delhi: {
    name: "Delhi",
    title: "Properties for Sale & Rent in Delhi NCR | Direct Owner Homes",
    eyebrow: "DELHI NCR REAL ESTATE",
    intro: "Find residential and commercial properties across Delhi NCR with zero middleman charges. Explore verified apartments and builder floors in South Delhi, Dwarka, Gurgaon, and Noida.",
    canonicalPath: "/delhi",
    hubs: ["Dwarka", "South Delhi", "Gurgaon Cyber City", "Noida Expressway", "Rohini"],
  },
  hyderabad: {
    name: "Hyderabad",
    title: "Properties for Sale & Rent in Hyderabad | Financial District Homes",
    eyebrow: "HYDERABAD REAL ESTATE",
    intro: "Explore direct owner flats and villas in Hyderabad's premier growth hubs. Connect with verified owners across Gachibowli, Hitec City, Kondapur, and Banjara Hills.",
    canonicalPath: "/hyderabad",
    hubs: ["Gachibowli", "Hitec City", "Kondapur", "Banjara Hills", "Madhapur"],
  },
  pune: {
    name: "Pune",
    title: "Properties for Sale & Rent in Pune | IT Corridor Homes & Flats",
    eyebrow: "PUNE REAL ESTATE",
    intro: "Compare verified apartments, ready-to-move homes and plots in Pune directly from owners. Explore listings in Hinjawadi, Baner, Wakad, Viman Nagar, and Kharadi.",
    canonicalPath: "/pune",
    hubs: ["Hinjawadi", "Baner", "Wakad", "Viman Nagar", "Kharadi"],
  },
  amritsar: {
    name: "Amritsar",
    title: "Properties for Sale & Rent in Amritsar | Residential Plots & Villas",
    eyebrow: "AMRITSAR REAL ESTATE",
    intro: "Verified residential and commercial plots, villas, and independent houses in Amritsar, Punjab. 100% direct seller deals with zero brokerage.",
    canonicalPath: "/amritsar",
    hubs: ["Model Town", "Ranjit Avenue", "Mall Road", "Circular Road", "GT Road"],
  },
};

const CATEGORY_LANDINGS: Record<
  string,
  {
    key: string;
    title: string;
    eyebrow: string;
    intro: string;
    canonicalPath: string;
  }
> = {
  apartments: {
    key: "apartment",
    title: "Flats & Apartments for Sale across India | Zero Brokerage",
    eyebrow: "FLATS & APARTMENTS",
    intro: "Find modern builder floors, multistory apartments, and luxury high-rises directly from owners. Complete transparency with zero broker commissions.",
    canonicalPath: "/apartments",
  },
  apartment: {
    key: "apartment",
    title: "Flats & Apartments for Sale across India | Zero Brokerage",
    eyebrow: "FLATS & APARTMENTS",
    intro: "Find modern builder floors, multistory apartments, and luxury high-rises directly from owners. Complete transparency with zero broker commissions.",
    canonicalPath: "/apartments",
  },
  houses: {
    key: "house",
    title: "Villas & Independent Houses for Sale | Direct Owner Homes",
    eyebrow: "VILLAS & HOUSES",
    intro: "Discover spacious independent houses, duplexes, and gated villas across India. Negotiate directly with property owners.",
    canonicalPath: "/houses",
  },
  house: {
    key: "house",
    title: "Villas & Independent Houses for Sale | Direct Owner Homes",
    eyebrow: "VILLAS & HOUSES",
    intro: "Discover spacious independent houses, duplexes, and gated villas across India. Negotiate directly with property owners.",
    canonicalPath: "/houses",
  },
  plots: {
    key: "plot",
    title: "Plots & Land for Sale across India | Verified Clear Title Plots",
    eyebrow: "PLOTS & LAND",
    intro: "Search verified residential, agricultural, and commercial plots with direct owner contact and clear title verification.",
    canonicalPath: "/plots",
  },
  plot: {
    key: "plot",
    title: "Plots & Land for Sale across India | Verified Clear Title Plots",
    eyebrow: "PLOTS & LAND",
    intro: "Search verified residential, agricultural, and commercial plots with direct owner contact and clear title verification.",
    canonicalPath: "/plots",
  },
  villas: {
    key: "villa",
    title: "Luxury Villas for Sale across India | Gated Communities",
    eyebrow: "LUXURY VILLAS",
    intro: "Browse standalone and gated community luxury villas with private gardens, parking, and premium amenities.",
    canonicalPath: "/villas",
  },
  villa: {
    key: "villa",
    title: "Luxury Villas for Sale across India | Gated Communities",
    eyebrow: "LUXURY VILLAS",
    intro: "Browse standalone and gated community luxury villas with private gardens, parking, and premium amenities.",
    canonicalPath: "/villas",
  },
  commercial: {
    key: "commercial",
    title: "Commercial Properties for Sale & Lease | Direct Owner Spaces",
    eyebrow: "COMMERCIAL REAL ESTATE",
    intro: "Offices, retail spaces, shops, and warehouses for sale or lease directly from property owners across India.",
    canonicalPath: "/commercial",
  },
  pg: {
    key: "pg",
    title: "PG & Co-Living Spaces for Rent | Verified Shared Homes",
    eyebrow: "PG & CO-LIVING",
    intro: "Furnished paying guest rooms and shared coliving accommodations across major Indian education and tech corridors.",
    canonicalPath: "/pg",
  },
};

const TRANSACTION_LANDINGS: Record<
  string,
  {
    transaction: "buy" | "rent";
    title: string;
    eyebrow: string;
    intro: string;
    canonicalPath: string;
  }
> = {
  buy: {
    transaction: "buy",
    title: "Properties for Sale across India | Direct Owner Real Estate",
    eyebrow: "BUY A HOME",
    intro: "Explore verified homes, apartments, plots, and commercial properties available for purchase across India with 0% brokerage.",
    canonicalPath: "/buy",
  },
  rent: {
    transaction: "rent",
    title: "Properties for Rent across India | Rental Homes & Flats",
    eyebrow: "RENT A HOME",
    intro: "Browse verified rental flats, independent houses, and commercial spaces. Connect directly with landlords without broker commissions.",
    canonicalPath: "/rent",
  },
};

export async function generateMetadata(props: DynamicPageProps): Promise<Metadata> {
  const resolved = await Promise.resolve(props.params);
  const slug = (resolved?.slug || "").toLowerCase().trim();

  if (INFO_PAGES[slug]) {
    const page = INFO_PAGES[slug];
    const canonical = getCanonicalUrl(page.canonicalPath);
    const fullTitle = `${page.eyebrow} | ${SITE_NAME}`;
    return {
      title: { absolute: fullTitle },
      description: page.intro,
      robots: INDEXABLE_ROBOTS,
      alternates: { canonical },
      openGraph: {
        title: fullTitle,
        description: page.intro,
        url: canonical,
        siteName: SITE_NAME,
        locale: "en_IN",
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: fullTitle,
        description: page.intro,
      },
    };
  }

  if (CITY_LANDINGS[slug]) {
    const city = CITY_LANDINGS[slug];
    const canonical = getCanonicalUrl(city.canonicalPath);
    const fullTitle = `${city.title} | ${SITE_NAME}`;
    return {
      title: { absolute: fullTitle },
      description: city.intro,
      robots: INDEXABLE_ROBOTS,
      alternates: { canonical },
      openGraph: {
        title: fullTitle,
        description: city.intro,
        url: canonical,
        siteName: SITE_NAME,
        locale: "en_IN",
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: fullTitle,
        description: city.intro,
      },
    };
  }

  if (CATEGORY_LANDINGS[slug]) {
    const category = CATEGORY_LANDINGS[slug];
    const canonical = getCanonicalUrl(category.canonicalPath);
    const fullTitle = `${category.title} | ${SITE_NAME}`;
    return {
      title: { absolute: fullTitle },
      description: category.intro,
      robots: INDEXABLE_ROBOTS,
      alternates: { canonical },
      openGraph: {
        title: fullTitle,
        description: category.intro,
        url: canonical,
        siteName: SITE_NAME,
        locale: "en_IN",
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: fullTitle,
        description: category.intro,
      },
    };
  }

  if (TRANSACTION_LANDINGS[slug]) {
    const tx = TRANSACTION_LANDINGS[slug];
    const canonical = getCanonicalUrl(tx.canonicalPath);
    const fullTitle = `${tx.title} | ${SITE_NAME}`;
    return {
      title: { absolute: fullTitle },
      description: tx.intro,
      robots: INDEXABLE_ROBOTS,
      alternates: { canonical },
      openGraph: {
        title: fullTitle,
        description: tx.intro,
        url: canonical,
        siteName: SITE_NAME,
        locale: "en_IN",
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: fullTitle,
        description: tx.intro,
      },
    };
  }

  return {
    title: { absolute: `Page Not Found | ${SITE_NAME}` },
    robots: { index: false, follow: false },
  };
}

export default async function DynamicPage(props: DynamicPageProps) {
  const resolved = await Promise.resolve(props.params);
  const slug = (resolved?.slug || "").toLowerCase().trim();

  // 1. Static Informational Pages
  if (INFO_PAGES[slug]) {
    const page = INFO_PAGES[slug];
    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: page.eyebrow, path: page.canonicalPath },
    ];
    return (
      <TrustLegalLayout
        page={page}
        breadcrumbSchema={generateBreadcrumbSchema(breadcrumbs)}
      />
    );
  }

  // 2. City Landing Pages
  if (CITY_LANDINGS[slug]) {
    const city = CITY_LANDINGS[slug];
    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: "Explore", path: "/search" },
      { name: city.name, path: city.canonicalPath },
    ];
    return (
      <div className="city-landing-wrapper">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateBreadcrumbSchema(breadcrumbs)),
          }}
        />
        <SiteHeader active="search" searchValue={city.name} />
        <main className="page-shell interior-page">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <span>/</span>
            <a href="/search">Explore</a>
            <span>/</span>
            <span>{city.name}</span>
          </nav>
          <section className="search-page-heading">
            <p className="eyebrow">{city.eyebrow}</p>
            <h1>
              Verified Direct Owner Properties in <em>{city.name}</em>
            </h1>
            <p>{city.intro}</p>
            <div className="city-micro-hubs" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "1rem" }}>
              <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--color-on-surface-variant)" }}>Popular Hubs:</span>
              {city.hubs.map((hub) => (
                <a
                  key={hub}
                  href={`/search?location=${encodeURIComponent(hub)}`}
                  style={{
                    padding: "0.25rem 0.75rem",
                    borderRadius: "9999px",
                    background: "var(--color-surface-container, #e5eeff)",
                    fontSize: "0.8125rem",
                    textDecoration: "none",
                    color: "var(--color-primary, #0045b7)",
                    fontWeight: 500,
                  }}
                >
                  {hub}
                </a>
              ))}
            </div>
          </section>
          <PropertySearchResults location={city.name} transaction="all" />
          <section className="seo-interlinking-section" style={{ padding: "3rem 1rem", borderTop: "1px solid var(--color-outline-variant, #e2e8f0)", marginTop: "2rem" }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "1rem" }}>Explore Properties in Other Top Indian Cities</h2>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              {Object.entries(CITY_LANDINGS)
                .filter(([key]) => key !== slug)
                .map(([, c]) => (
                  <a key={c.canonicalPath} href={c.canonicalPath} style={{ color: "var(--color-primary, #0045b7)", textDecoration: "underline", fontSize: "0.9375rem" }}>
                    Properties in {c.name}
                  </a>
                ))}
            </div>
          </section>
          <SiteFooter />
        </main>
      </div>
    );
  }

  // 3. Category Landing Pages
  if (CATEGORY_LANDINGS[slug]) {
    const category = CATEGORY_LANDINGS[slug];
    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: "Explore", path: "/search" },
      { name: category.eyebrow, path: category.canonicalPath },
    ];
    return (
      <div className="category-landing-wrapper">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateBreadcrumbSchema(breadcrumbs)),
          }}
        />
        <SiteHeader active="search" />
        <main className="page-shell interior-page">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <span>/</span>
            <a href="/search">Explore</a>
            <span>/</span>
            <span>{category.eyebrow}</span>
          </nav>
          <section className="search-page-heading">
            <p className="eyebrow">{category.eyebrow}</p>
            <h1>{category.title}</h1>
            <p>{category.intro}</p>
          </section>
          <PropertySearchResults category={category.key} transaction="all" />
          <section className="seo-interlinking-section" style={{ padding: "3rem 1rem", borderTop: "1px solid var(--color-outline-variant, #e2e8f0)", marginTop: "2rem" }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "1rem" }}>Browse Other Property Types</h2>
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              {["apartments", "houses", "plots", "villas", "commercial", "pg"]
                .filter((catKey) => catKey !== slug && CATEGORY_LANDINGS[catKey])
                .map((catKey) => (
                  <a key={catKey} href={`/${catKey}`} style={{ color: "var(--color-primary, #0045b7)", textDecoration: "underline", fontSize: "0.9375rem" }}>
                    {CATEGORY_LANDINGS[catKey].eyebrow}
                  </a>
                ))}
            </div>
          </section>
          <SiteFooter />
        </main>
      </div>
    );
  }

  // 4. Transaction Landing Pages (/buy, /rent)
  if (TRANSACTION_LANDINGS[slug]) {
    const tx = TRANSACTION_LANDINGS[slug];
    const breadcrumbs = [
      { name: "Home", path: "/" },
      { name: "Explore", path: "/search" },
      { name: tx.eyebrow, path: tx.canonicalPath },
    ];
    return (
      <div className="transaction-landing-wrapper">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateBreadcrumbSchema(breadcrumbs)),
          }}
        />
        <SiteHeader active={tx.transaction === "buy" ? "buy" : "rent"} />
        <main className="page-shell interior-page">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <span>/</span>
            <a href="/search">Explore</a>
            <span>/</span>
            <span>{tx.eyebrow}</span>
          </nav>
          <section className="search-page-heading">
            <p className="eyebrow">{tx.eyebrow}</p>
            <h1>{tx.title}</h1>
            <p>{tx.intro}</p>
          </section>
          <PropertySearchResults transaction={tx.transaction} />
          <SiteFooter />
        </main>
      </div>
    );
  }

  // 5. Unknown Route: Trigger standard 404
  notFound();
}
