import { defineArrayMember, defineField, defineType } from "sanity";
import { PhotosInput } from "./PhotosInput";

const today = () => new Date().toLocaleDateString("en-CA"); // 2026-12-25, in your own time zone

const alt = defineField({
  name: "alt",
  title: "Description",
  type: "string",
  description: "What the photo shows, for people who cannot see it. You can leave it empty.",
});

// The site makes the link from the name. This is only for a name that changes later.
const slug = defineField({
  name: "slug",
  title: "Link",
  type: "slug",
  description: "You can leave this empty. If you change the name later, put the old link here, so it keeps working.",
  options: { source: "title", maxLength: 80 },
});

const series = defineType({
  name: "series",
  title: "Series",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Name", type: "string", description: "One or two words.", validation: (rule) => rule.required().max(40) }),
    defineField({
      name: "photos",
      title: "Photos",
      type: "array",
      description: "Drag them into order. The first one is the cover.",
      of: [defineArrayMember({ type: "image", options: { hotspot: true }, fields: [alt] })],
      options: { layout: "grid" },
      components: { input: PhotosInput },
      validation: (rule) => rule.required().min(1),
    }),
    defineField({ name: "date", title: "Date of the shoot", type: "date", description: "Puts the newest series first. The site does not show it.", initialValue: today, validation: (rule) => rule.required() }),
    slug,
  ],
  orderings: [{ name: "newest", title: "Newest first", by: [{ field: "date", direction: "desc" }] }],
  preview: {
    select: { title: "title", media: "photos.0", photos: "photos" },
    prepare: ({ title, media, photos }) => {
      const count = Object.keys(photos ?? {}).length;
      return { title, media, subtitle: `${count} ${count === 1 ? "photo" : "photos"}` };
    },
  },
});

const post = defineType({
  name: "post",
  title: "Journal post",
  type: "document",
  fields: [
    defineField({ name: "title", title: "Title", type: "string", validation: (rule) => rule.required().max(100) }),
    defineField({ name: "date", title: "Date", type: "date", description: "Shown on the post.", initialValue: today, validation: (rule) => rule.required() }),
    defineField({ name: "cover", title: "Cover photo", type: "image", options: { hotspot: true }, fields: [alt], validation: (rule) => rule.required().assetRequired() }),
    defineField({
      name: "body",
      title: "Text and photos",
      type: "array",
      of: [
        defineArrayMember({
          type: "block",
          styles: [{ title: "Text", value: "normal" }, { title: "Heading", value: "h2" }, { title: "Quote", value: "blockquote" }],
          marks: {
            decorators: [{ title: "Bold", value: "strong" }, { title: "Italic", value: "em" }],
            annotations: [
              {
                name: "link",
                title: "Link",
                type: "object",
                fields: [defineField({ name: "href", title: "Address", type: "url", validation: (rule) => rule.uri({ scheme: ["https", "http", "mailto"] }) })],
              },
            ],
          },
        }),
        defineArrayMember({ type: "image", options: { hotspot: true }, fields: [alt] }),
      ],
    }),
    slug,
  ],
  orderings: [{ name: "newest", title: "Newest first", by: [{ field: "date", direction: "desc" }] }],
  preview: { select: { title: "title", subtitle: "date", media: "cover" } },
});

export const schemaTypes = [series, post];
