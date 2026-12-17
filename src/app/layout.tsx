import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import Script from "next/script";
import { ScrollProgress } from "@/components/ui/ScrollProgress";
import { hiring, profile } from "@/data/profile";
import { servicePlans, retainerPlans } from "@/data/services";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const title = `${profile.name} — ${profile.title}, Sydney`;
const homepage = `${profile.website}/`;

export const metadata: Metadata = {
  metadataBase: new URL(profile.website),
  title,
  description: profile.description,
  alternates: {
    canonical: homepage,
    types: {
      "application/json": [{ url: "/api/services", title: "Freelance services and hiring details" }],
    },
  },
  authors: [{ name: profile.name }],
  creator: profile.name,
  openGraph: {
    type: "website",
    locale: "en_AU",
    url: homepage,
    title,
    description: profile.description,
    siteName: profile.name,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: profile.description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const provider = { "@id": `${homepage}#developer` };

const profileSchema = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: homepage,
  name: title,
  mainEntity: {
    ...provider,
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.title,
    description: profile.description,
    url: homepage,
    email: profile.contact,
    sameAs: [profile.linkedin, profile.github],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Sydney",
      addressRegion: "NSW",
      addressCountry: "AU",
    },
    knowsAbout: profile.skills,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Project and contract inquiries",
      url: hiring.projectBriefUrl,
      email: profile.contact,
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Freelance development packages and monthly retainers",
      url: `${homepage}#plans`,
      itemListElement: [...servicePlans, ...retainerPlans].map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        url: `${homepage}#${plan.id}`,
        seller: provider,
        itemOffered: {
          "@type": "Service",
          name: plan.name,
          description: plan.description,
          provider,
          areaServed: { "@type": "Country", name: "Australia" },
        },
        priceSpecification: "startingPrice" in plan
          ? {
              "@type": "PriceSpecification",
              minPrice: plan.startingPrice,
              priceCurrency: plan.currency,
            }
          : {
              "@type": "UnitPriceSpecification",
              price: plan.pricePerMonth,
              priceCurrency: plan.currency,
              unitCode: "MON",
              unitText: "month",
              description: `${plan.hoursPerMonth} hours per month`,
            },
      })),
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="business-profile-verification" content="SaXt0-MvgNiofIIO7JpeSXqF-qNB2_-TDsa1Ei771Lk" />
        <link rel="describedby" type="text/plain" href="/llms.txt" title="Freelance hiring guide" />
      </head>
      <body className={`${playfairDisplay.variable} ${inter.variable}`}>
        {/*
          beforeInteractive injects into the server-rendered <head> at the framework level,
          completely outside React's virtual DOM — no head cache interference, no hydration conflict.
          Priority: 1. localStorage  2. system prefers-color-scheme
        */}
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=(t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.setAttribute('data-theme',d?'dark':'light');document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema).replace(/</g, "\\u003c") }}
        />
        <ScrollProgress />
        {children}
      </body>
    </html>
  );
}
