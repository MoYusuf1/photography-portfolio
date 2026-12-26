import { base } from "./config";
import type { Post } from "./content";

// Only to see how a post looks before the admin is connected. It never appears on the published site.
const text = (_key: string, words: string, style = "normal") =>
  ({ _type: "block", _key, style, markDefs: [], children: [{ _type: "span", _key: `${_key}s`, text: words, marks: [] }] }) as const;

const picture = (name: string, w: number, h: number) => ({
  src: `${base}/photos/small/${name}`, srcSet: `${base}/photos/small/${name} 720w, ${base}/photos/${name} ${w}w`, w, h, alt: "Sample photo", at: "50% 50%",
});

export const samplePost: Post = {
  title: "Sample Post: How Your Journal Will Look",
  slug: "sample-post",
  date: "2026-12-25",
  cover: picture("20261225-38d42861.jpg", 1793, 2241),
  body: [
    { _type: "photo", _key: "p1", photo: picture("20261225-7074851d.jpg", 1562, 1952) },
    text("a", "This is sample text. It shows how a post looks on your site, and it never goes online."),
    text("b", "You write a post in the admin page: a title, a date, a cover photo and your words. You can put photos between the paragraphs."),
    text("c", "A heading looks like this", "h2"),
    text("d", "Press Publish and the post appears in the Journal, with the newest one first."),
  ] as Post["body"],
};
