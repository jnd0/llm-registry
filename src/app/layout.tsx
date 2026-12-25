import { PricingSession } from "@/components/pricing-session";
import type { Metadata } from "next";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { TooltipProvider } from "@/components/ui/tooltip";
import { siteName, siteUrl } from "@/lib/site";
import { toSafeJsonLd } from "@/lib/security";
import "./globals.css";

const defaultDescription =
  "Compare language model API prices, context limits and features. Estimate monthly costs for your workload.";
const defaultOgImage = `${siteUrl}/opengraph-image.png`;

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteName,
  url: siteUrl,
  description: defaultDescription,
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteName,
  url: siteUrl,
};

export const metadata: Metadata = {
  icons: { icon: "/registry.svg" },
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} | API pricing and model comparison`,
    template: `%s | ${siteName}`,
  },
  description: defaultDescription,
  keywords: ["LLM API pricing", "token cost calculator", "ai model comparison", "llm registry"],
  applicationName: siteName,
  category: "technology",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: `${siteName} | API pricing and model comparison`,
    description: defaultDescription,
    url: siteUrl,
    siteName,
    type: "website",
    images: [
      {
        url: defaultOgImage,
        width: 1200,
        height: 630,
        alt: `${siteName} API cost calculator and model comparison`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} | API pricing and model comparison`,
    description: defaultDescription,
    images: [defaultOgImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const themeColorScript = `
  try {
    const stored = localStorage.getItem("theme") || "system";
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = stored === "dark" || (stored === "system" && prefersDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0e1017' : '#f8f9fc');
  } catch {}
`;

const themeScript = `
(() => {
  try {
    const stored = localStorage.getItem("theme") || "system";
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = stored === "dark" || (stored === "system" && prefersDark);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.dataset.theme = stored;
  } catch {
    document.documentElement.classList.add("dark");
    document.documentElement.dataset.theme = "system";
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title="LLM Registry model releases"
          href="/releases.xml"
        />
        <meta name="theme-color" content="#0e1017" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toSafeJsonLd(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toSafeJsonLd(organizationJsonLd) }}
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: themeColorScript }} />
      </head>
      <body
        className={`min-h-screen overflow-x-hidden bg-background font-sans text-foreground antialiased selection:bg-primary/20 selection:text-primary`}
      >
        <TooltipProvider>
          <NuqsAdapter>
            <div className="relative flex min-h-screen flex-col">
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
              >
                Skip to content
              </a>

              <PricingSession>
                <Navbar />
                <main
                  id="main-content"
                  className="w-full max-w-[1240px] relative z-10 flex-1 mx-auto px-4 py-7 sm:px-8 md:py-10"
                >
                  {children}
                </main>
                <Footer />
              </PricingSession>
            </div>
          </NuqsAdapter>
        </TooltipProvider>
      </body>
    </html>
  );
}
