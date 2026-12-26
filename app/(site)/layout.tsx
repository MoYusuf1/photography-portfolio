import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { base, config } from "@/lib/config";
import { describe, getPosts, getSeries } from "@/lib/content";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--inter" });

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export async function generateMetadata(): Promise<Metadata> {
  const [first] = await getSeries();
  return {
    metadataBase: new URL(new URL(config.url).origin), // the photos have the folder in their address already
    title: { default: config.name, template: `%s, ${config.name}` },
    description: describe,
    icons: `${base}/favicon.svg`,
    openGraph: { title: config.name, description: describe, type: "website", images: first && [first.photos[0].src] },
    twitter: { card: "summary_large_image" },
  };
}

// The black opening shows once a visit, and only on the front page.
const seen = `try{if(sessionStorage.seen||location.pathname!=="${base}/"||location.hash)document.documentElement.classList.add("seen");sessionStorage.seen=1}catch{}`;

export default async function Layout({ children }: { children: ReactNode }) {
  const [series, posts] = await Promise.all([getSeries(), getPosts()]);
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: seen }} />
        <Shell series={series.map(({ title, slug }) => ({ title, slug }))} hasJournal={posts.length > 0} cover={series[0]?.photos[0]}>{children}</Shell>
      </body>
    </html>
  );
}
