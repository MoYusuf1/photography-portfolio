import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { sanity } from "./lib/config";
import { schemaTypes } from "./sanity/schema";

// The admin page, at /admin
export default defineConfig({
  title: "Mohamed Yusuf",
  projectId: sanity.projectId || "none",
  dataset: sanity.dataset,
  basePath: "/admin",
  schema: { types: schemaTypes },
  // One person writes here, so the tools for teams stay out of the way.
  releases: { enabled: false },
  scheduledDrafts: { enabled: false },
  tasks: { enabled: false },
  announcements: { enabled: false },
  document: { comments: { enabled: false } },
  plugins: [
    structureTool({
      title: "Content",
      structure: (S) => {
        // The same order as on the site
        const newest = [{ field: "date", direction: "desc" as const }, { field: "_createdAt", direction: "desc" as const }];
        return S.list()
          .title("Your site")
          .items([
            S.listItem().title("Photos").id("photos").child(S.documentTypeList("series").title("Photos").defaultOrdering(newest)),
            S.listItem().title("Journal").id("journal").child(S.documentTypeList("post").title("Journal").defaultOrdering(newest)),
          ]);
      },
    }),
  ],
});
