/** The folder of the site in its address: links to files start with it. Links to pages get it from Next.js. */
export const base = process.env.NEXT_PUBLIC_BASE ?? "";

export const config = {
  name: "Mohamed Yusuf",
  city: "Minneapolis",
  email: "mymohamedyusuf@gmail.com",
  url: "https://moyusuf1.github.io/photography-portfolio",
  book: "https://calendar.app.google/1jQS7v5RrvbX7D3cA",
  instagram: "https://www.instagram.com/myusuf.studio/",
  copyright: "© 2026 Mohamed Yusuf",
};

export const sanity = {
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2026-12-01",
};
