import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist_Mono, Noto_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Dock } from "@/components/hand/dock";
import { Hand } from "@/components/hand/hand";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { getCursors, getPacks } from "@/lib/art/load";
import { SITE } from "@/lib/site";
import { EFFECTS } from "@/registry/effects";
import "./globals.css";

// The site is set in Segoe UI. Noto Sans is its closest relative, and stands
// in on machines that don't have it, so it is never worth preloading.
const noto = Noto_Sans({
  variable: "--font-noto",
  subsets: ["latin"],
  style: ["normal", "italic"],
  preload: false,
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // Only code uses it, and code is never the first thing on a page.
  preload: false,
});

const title = "Cursor Gallery: animated cursors, pointer packs and effects";
const description = `${getCursors().length} animated cursors, ${getPacks().length} pointer packs and ${EFFECTS.length} effects for React, HTML and your desktop. Hover to try one, then copy it. Free and MIT licensed.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: title, template: "%s | Cursor Gallery" },
  description,
  authors: [{ name: SITE.author, url: SITE.authorUrl }],
  creator: SITE.author,
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE.url,
    siteName: SITE.name,
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    creator: SITE.xHandle,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Plain-text guides for AI agents, see https://llmstxt.org */}
        <link
          rel="alternate"
          type="text/markdown"
          href="/llms.txt"
          title="Cursor Gallery for LLMs"
        />
        <link
          rel="alternate"
          type="application/rss+xml"
          href="/journal/feed.xml"
          title="Cursor Gallery journal"
        />
      </head>
      <body className={`${noto.variable} ${geistMono.variable}`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <Hand />
          <Dock />
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
