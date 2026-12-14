import type { Metadata } from "next";
import { SOCIAL_URLS } from "@/src/components/social-links";

const aboutPageJsonLd = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  name: "About CEO JACK Learning Hub",
  url: "https://ceojacklearninghub.com/about",
  mainEntity: {
    "@type": "Organization",
    "@id": "https://ceojacklearninghub.com/#organization",
    name: "CEO JACK Learning Hub",
    url: "https://ceojacklearninghub.com",
    sameAs: Object.values(SOCIAL_URLS),
  },
};

export const metadata: Metadata = {
  title: "About CEO JACK Learning Hub | Our Mission and Learning Hubs",
  description:
    "Discover CEO JACK Learning Hub’s mission and connected Education, Digital Skills, Entrepreneurship and JACK AI hubs, designed to turn learning into practical action.",
  alternates: { canonical: "https://ceojacklearninghub.com/about" },
  openGraph: {
    type: "website",
    url: "https://ceojacklearninghub.com/about",
    title: "About CEO JACK Learning Hub | Learn. Create. Develop.",
    description:
      "Meet CEO JACK Learning Hub and explore its connected pathways in education, digital skills and entrepreneurship.",
    images: [
      {
        url: "https://ceojacklearninghub.com/assets/images/banner.jpeg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "CEO JACK Learning Hub — Learn, Create, Develop",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "About CEO JACK Learning Hub",
    description:
      "Explore our mission and connected learning hubs for education, digital skills and entrepreneurship.",
    images: ["https://ceojacklearninghub.com/assets/images/banner.jpeg"],
  },
  robots: { index: true, follow: true },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(aboutPageJsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
