import type { Metadata } from "next";
import { Picture } from "@/components/Picture";
import { To } from "@/components/Shell";
import { day, getPosts } from "@/lib/content";

export const metadata: Metadata = { title: "Journal" };

export default async function Page() {
  const posts = await getPosts();
  return (
    <main className="journal">
      <h1 className="sr">Journal</h1>
      {!posts.length && <p className="none">No posts yet.</p>}
      <ul className="posts">
        {posts.map(({ title, slug, date, cover }, i) => (
          <li key={slug}>
            <To href={`/journal/${slug}/`}>
              <Picture photo={{ ...cover, alt: "" }} sizes="(max-width: 899px) 48vw, 17vw" eager={i < 4} crop />
              <div>
                <time dateTime={date}>{day(date)}</time>
                <h2>{title}</h2>
              </div>
            </To>
          </li>
        ))}
      </ul>
    </main>
  );
}
