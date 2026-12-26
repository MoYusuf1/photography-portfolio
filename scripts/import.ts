// Copies the photos of this folder into Sanity, once: npm run import
// A series that is there already is left alone.
import { createReadStream } from "node:fs";
import path from "node:path";
import { getCliClient } from "sanity/cli";
import { slugify } from "../lib/content";
import local from "../lib/photos.json";

const client = getCliClient({ apiVersion: "2026-12-01" });

for (const { title, date, photos } of local) {
  const slug = slugify(title);
  if (await client.fetch(`count(*[_type == "series" && slug.current == $slug])`, { slug }, { perspective: "raw" })) {
    console.log(`${title}: already there`);
    continue;
  }
  const images = [];
  for (const { src } of photos) {
    const file = path.join(process.cwd(), "public", src);
    const asset = await client.assets.upload("image", createReadStream(file), { filename: path.basename(file) });
    images.push({ _type: "image", _key: asset._id.slice(6, 18), asset: { _type: "reference", _ref: asset._id } });
  }
  await client.createIfNotExists({ _id: `series-${slug}`, _type: "series", title, slug: { _type: "slug", current: slug }, date, photos: images });
  console.log(`${title}: ${images.length} photos`);
}
