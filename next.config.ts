import type { NextConfig } from "next";

// The finished site is plain files, so any host can serve it and there is no server to attack or pay for.
export default {
  output: process.env.NODE_ENV === "production" ? "export" : undefined,
  basePath: process.env.NEXT_PUBLIC_BASE || undefined,
  trailingSlash: true,
  // Without Sanity there is no admin, and its large files stay out of the site.
  pageExtensions: [...(process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ? ["admin.tsx"] : []), "tsx", "ts"],
  devIndicators: false,
} satisfies NextConfig;
