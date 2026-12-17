import type { Metadata, Viewport } from "next";
import { Archivo, Chewy, Figtree } from "next/font/google";
import WrappedApp from "./WrappedApp";

const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-tw-display", display: "swap" });
const body = Figtree({ subsets: ["latin"], variable: "--font-tw-body", display: "swap" });
const wordmark = Chewy({ subsets: ["latin"], weight: "400", variable: "--font-wordmark", display: "swap" });

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#000000" };

const HOME = "https://tiktok-wrapped.com/";
const TITLE = "TikTok Wrapped 2026 – Free Watch Time & Stats";
const DESCRIPTION =
  "Get your free TikTok Wrapped 2026. See your estimated watch time, video count and longest scroll. Try a demo or open your TikTok export right on your device.";
const SITE_NAME = "TikTok Wrapped";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: HOME },
  robots: { index: true, follow: true },
  icons: { icon: "/badger-mark.svg", apple: "/apple-icon.png" },
  openGraph: {
    type: "website",
    url: HOME,
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: `${HOME}og.png?v=2`, width: 1200, height: 630, alt: "TikTok Wrapped 2026" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [`${HOME}og.png?v=2`] },
};

export default function WrappedPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: HOME }),
        }}
      />
      <WrappedApp fontClass={`${display.variable} ${body.variable} ${wordmark.variable}`} />
    </>
  );
}
