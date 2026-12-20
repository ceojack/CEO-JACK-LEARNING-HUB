import type { Metadata } from "next";
import { Suspense } from "react";
import { ScrollToTop } from "@/src/components/scroll-to-top";
import { CookieConsent } from "@/src/components/cookie-consent";
import { CursorEffects } from "@/src/components/cursor-effects";
import { SOCIAL_URLS } from "@/src/components/social-links";
import "./globals.css";
import { GoogleAnalytics } from '@next/third-parties/google'

// Publish only the verified/supplied profile URLs in the Organization schema.
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://ceojacklearninghub.com/#organization",
  name: "CEO JACK LEARNING HUB",
  url: "https://ceojacklearninghub.com",
  logo: "https://ceojacklearninghub.com/assets/images/logo1.webp",
  sameAs: Object.values(SOCIAL_URLS),
};

export const metadata: Metadata = {
  title: {
    default: "CEO JACK LEARNING HUB | Education, Digital Skills & Entrepreneurship",
    template: "%s | CEO JACK LEARNING HUB",
  },

  description:
    "Explore CEO JACK LEARNING HUB, an online learning platform offering educational resources, digital skills training, technology courses, business education, entrepreneurship guidance and practical learning opportunities for students and aspiring entrepreneurs.",

  keywords: [
    "CEO JACK LEARNING HUB",
    "Online Learning Platform",
    "Education Platform Uganda",
    "Digital Skills Training",
    "Learn Programming Online",
    "Web Development Courses",
    "HTML CSS JavaScript",
    "Python Programming",
    "Entrepreneurship Education",
    "Business Education",
    "Online Education Africa",
    "Digital Literacy",
    "Technology Education",
    "Student Learning Resources",
  ],

  authors: [
    {
      name: "CEO JACK",
      url: "https://ceojacklearninghub.com",
    },
  ],

  creator: "CEO JACK",
  applicationName: "CEO JACK LEARNING HUB",

  manifest: "/site.webmanifest",

  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico", sizes: "any", type: "image/x-icon" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },

  metadataBase: new URL("https://ceojacklearninghub.com"),

  alternates: {
    canonical: "/",
  },

  openGraph: {
    title: "CEO JACK LEARNING HUB",
    description:
      "Learn, create, and develop with education, digital skills, entrepreneurship, and practical learning resources.",

    url: "https://ceojacklearninghub.com/",
    siteName: "CEO JACK LEARNING HUB",
    locale: "en_UG",
    type: "website",

    images: [
      {
        url: "https://ceojacklearninghub.com/assets/images/banner.jpeg",
        secureUrl: "https://ceojacklearninghub.com/assets/images/banner.jpeg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "CEO JACK LEARNING HUB",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "CEO JACK LEARNING HUB",
    description:
      "Education, digital skills and entrepreneurship resources. Learn new skills, explore technology and develop your entrepreneurial potential.",

    images: ["https://ceojacklearninghub.com/assets/images/banner.jpeg"],
  },

  robots: {
    index: true,
    follow: true,

    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* rel="me" declares the organization's official social profile links. */}
        {Object.values(SOCIAL_URLS).map((url) => <link key={url} rel="me" href={url} />)}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://api.fontshare.com/v2/css?f[]=satoshi@400,700,900&f[]=clash-display@600,700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {/* Apply the theme before page content hydrates; keep this outside <head>, which AdSense mutates. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(()=>{try{const p=localStorage.getItem("ceojack-theme");const v=p==="light"||p==="system"?p:"dark";const light=v==="light"||(v==="system"&&matchMedia("(prefers-color-scheme: light)").matches);document.documentElement.dataset.themePreference=v;document.documentElement.dataset.theme=light?"light":"dark";}catch{document.documentElement.dataset.theme="dark";}})();`,
          }}
        />
        <Suspense fallback={null}>
          <ScrollToTop />
        </Suspense>
        {children}
        <CursorEffects />
        {/* Keep JSON-LD out of <head>, where AdSense may mutate script nodes before hydration. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <CookieConsent />
        {/* Use a native async tag here: Next Script adds data-nscript, which AdSense flags. */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3891995236976645"
          crossOrigin="anonymous"
        />
      </body>
      <GoogleAnalytics gaId="G-XY18MCK21Y" />
    </html>
  );
}
