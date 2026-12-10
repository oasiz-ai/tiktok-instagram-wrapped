import type { Metadata, Viewport } from "next";
import { Archivo, Chewy, Figtree } from "next/font/google";
import WrappedApp from "./WrappedApp";

const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-tw-display", display: "swap" });
const body = Figtree({ subsets: ["latin"], variable: "--font-tw-body", display: "swap" });
const wordmark = Chewy({ subsets: ["latin"], weight: "400", variable: "--font-wordmark", display: "swap" });

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#000000" };

const HOME = "https://instagram-wrapped.com/";
const TITLE = "Your Instagram Wrapped 2026 | Likes, Reels and Stats";
const DESCRIPTION =
  "Get your free Instagram Wrapped 2026. See what you loved, who got all your Reels, and when you were most active.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: HOME },
  robots: { index: true, follow: true },
  icons: { icon: "/badger-mark.svg", apple: "/apple-icon.png" },
  openGraph: {
    type: "website",
    url: HOME,
    siteName: "Instagram Wrapped 2026",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: `${HOME}og.png?v=2`, width: 1200, height: 630, alt: "Instagram Wrapped 2026" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [`${HOME}og.png?v=2`] },
};

export default function InstagramWrappedPage() {
  return <WrappedApp fontClass={`${display.variable} ${body.variable} ${wordmark.variable}`} />;
}
