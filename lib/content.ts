import type { PortableTextBlock } from "@portabletext/react";
import { base, config, sanity } from "./config";
import local from "./photos.json";
import { samplePost } from "./sample-post";

export type Photo = { src: string; srcSet: string; w: number; h: number; alt: string; at: string };
export type Series = { title: string; slug: string; photos: Photo[] };
export type Post = { title: string; slug: string; date: string; cover: Photo; body: Body };
export type Body = (PortableTextBlock | { _type: "photo"; _key: string; photo: Photo })[];

// Until Sanity is connected, the site shows the photos that are in this folder.
export const connected = Boolean(sanity.projectId);

type Raw = { url: string; w: number; h: number; alt?: string; x?: number; y?: number };
const WIDTHS = [480, 720, 1080, 1600, 2200];

/** Sanity makes each size, in the best format the browser knows. */
function photo(raw: Raw, alt: string): Photo {
  const size = (w: number) => `${raw.url}?w=${w}&q=82&fit=max&auto=format`;
  const widths = [...WIDTHS.filter((w) => w < raw.w), Math.min(raw.w, 2800)];
  return {
    src: size(720),
    srcSet: widths.map((w) => `${size(w)} ${w}w`).join(", "),
    w: raw.w,
    h: raw.h,
    alt: raw.alt || alt,
    at: `${(raw.x ?? 0.5) * 100}% ${(raw.y ?? 0.5) * 100}%`, // the point you marked in the admin stays in view where a photo is cropped
  };
}

/** The link of a series or a post: the one set in the admin, or else its name. Two with the same name get a number. */
export const slugify = (title: string) =>
  title.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function withLinks<T extends { title: string; slug: string | null }>(items: T[]) {
  const taken = new Set(items.flatMap(({ slug }) => slug ?? []));
  // The oldest one keeps the plain link, so a new one never takes it over.
  const made = new Map([...items].reverse().filter(({ slug }) => !slug).map((item) => {
    const plain = slugify(item.title) || "untitled";
    let slug = plain;
    for (let n = 2; taken.has(slug); n++) slug = `${plain}-${n}`;
    taken.add(slug);
    return [item, slug] as const;
  }));
  return items.map((item) => ({ ...item, slug: item.slug ?? made.get(item)! }));
}

async function ask<T>(query: string): Promise<T> {
  const url = new URL(`https://${sanity.projectId}.api.sanity.io/v${sanity.apiVersion}/data/query/${sanity.dataset}`);
  url.searchParams.set("query", query);
  url.searchParams.set("perspective", "published");
  const res = await fetch(url, { cache: process.env.NODE_ENV === "production" ? "force-cache" : "no-store" });
  if (!res.ok) throw new Error(`Sanity answered ${res.status}: ${await res.text()}`); // stop here, never publish an empty site
  return (await res.json()).result;
}

const IMAGE = `"url": asset->url, "w": asset->metadata.dimensions.width, "h": asset->metadata.dimensions.height, alt, "x": hotspot.x, "y": hotspot.y`;

export async function getSeries(): Promise<Series[]> {
  if (!connected) {
    return local.map(({ title, photos }) => ({
      title,
      slug: slugify(title),
      photos: photos.map((p, i) => {
        const large = base + p.src;
        const small = large.replace("photos/", "photos/small/");
        return { src: small, srcSet: `${small} 720w, ${large} ${p.w}w`, w: p.w, h: p.h, alt: `${title}, photo ${i + 1}`, at: "50% 50%" };
      }),
    }));
  }
  const found = await ask<{ title: string; slug: string | null; photos: Raw[] | null }[]>(
    `*[_type == "series" && defined(title)] | order(date desc, _createdAt desc) { title, "slug": slug.current, "photos": photos[defined(asset)] { ${IMAGE} } }`
  );
  return withLinks(found)
    .filter(({ photos }) => photos?.length)
    .map(({ title, slug, photos }) => ({ title, slug, photos: photos!.map((p, i) => photo(p, `${title}, photo ${i + 1}`)) }));
}

export async function getPosts(): Promise<Post[]> {
  if (!connected) return process.env.SHOW_SAMPLE_POST ? [samplePost] : [];
  type RawPost = { title: string; slug: string | null; date: string; cover: Raw | null; body: ({ _type: string; _key: string } & Partial<Raw>)[] | null };
  const found = await ask<RawPost[]>(
    `*[_type == "post" && defined(title) && date <= string::split(string(now()), "T")[0]] | order(date desc, _createdAt desc) { title, "slug": slug.current, date, "cover": cover { ${IMAGE} }, "body": body[] { ..., _type == "image" => { ${IMAGE} } } }`
  );
  return withLinks(found)
    .filter(({ cover }) => cover?.url)
    .map(({ body, cover, ...post }) => ({
      ...post,
      cover: photo(cover!, post.title),
      body: (body ?? []).flatMap((block): Body => {
        if (block._type !== "image") return [block as PortableTextBlock];
        return block.url ? [{ _type: "photo", _key: block._key, photo: photo(block as unknown as Raw, `Photo in ${post.title}`) }] : [];
      }),
    }));
}

export const day = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export const describe = `${config.name}, photographer in ${config.city}.`;
