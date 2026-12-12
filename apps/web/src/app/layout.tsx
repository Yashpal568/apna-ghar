import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import Script from 'next/script';
import './globals.css';
import MobileBottomNav from './components/MobileBottomNav';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  INDEXABLE_ROBOTS,
  generateRootSchemas,
} from './utils/seo';
import { getBuildSha } from './utils/buildInfo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: '%s | Apna Ghar',
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  icons: { icon: '/icon.svg', shortcut: '/icon.svg', apple: '/icon.svg' },
  robots: INDEXABLE_ROBOTS,
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 512,
        height: 512,
        alt: 'Apna Ghar Direct Owner Marketplace',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  alternates: {
    canonical: '/',
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const publishableKey =
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    process.env.CLERK_PUBLISHABLE_KEY;

  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateRootSchemas()),
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&amp;family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&amp;display=swap" rel="stylesheet" />
      </head>
      <body data-build-sha={getBuildSha()}>
        {process.env.VERCEL === '1' ? (
          <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
        ) : null}
        {publishableKey ? (
          <ClerkProvider
            publishableKey={publishableKey}
            localization={{
              signIn: {
                start: {
                  title: 'Sign in to Apna Ghar',
                  subtitle: 'Welcome back! Please sign in to continue',
                },
              },
              signUp: {
                start: {
                  title: 'Create your Apna Ghar account',
                  subtitle: 'Find a place to call home',
                },
              },
            }}
          >
            {children}
            <MobileBottomNav />
          </ClerkProvider>
        ) : (
          <>
            {children}
            <MobileBottomNav />
          </>
        )}
      </body>
    </html>
  );
}
