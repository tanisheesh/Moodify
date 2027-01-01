import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SplashScreen } from "@/components/splash-screen";
import { Studio } from "@/components/studio";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/config/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: SITE_URL,
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Any",
  description: SITE_DESCRIPTION,
  author: {
    "@type": "Person",
    name: "Tanish Poddar",
    url: "https://tanisheesh.in",
  },
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json">{JSON.stringify(JSON_LD)}</script>
      <SplashScreen />
      <Studio>
        <SiteFooter />
      </Studio>
    </>
  );
}
