import { PortableText, type PortableTextBlock } from "@portabletext/react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Picture } from "@/components/Picture";
import { day, getPosts, type Photo } from "@/lib/content";

type Props = { params: Promise<{ slug: string }> };

// The published site needs at least one address here, also before the first post. That one shows "not found".
export const generateStaticParams = async () => {
  const posts = await getPosts();
  return posts.length ? posts.map(({ slug }) => ({ slug })) : [{ slug: "none" }];
};

const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return (await getPosts()).find((post) => post.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await find(params);
  return post ? { title: post.title, openGraph: { title: post.title, type: "article", publishedTime: post.date, images: [post.cover.src] } } : {};
}

const parts = {
  types: { photo: ({ value }: { value: { photo: Photo } }) => <Picture photo={value.photo} sizes="(max-width: 899px) 96vw, 25vw" /> },
  marks: { link: ({ value, children }: { value?: { href?: string }; children: React.ReactNode }) => <a href={value?.href} rel="noopener noreferrer">{children}</a> },
};

export default async function Page({ params }: Props) {
  const post = await find(params);
  if (!post) notFound();
  return (
    <main className="post">
      <Picture className="post__cover" photo={post.cover} sizes="42vw" eager crop />
      <article className="post__text">
        <time dateTime={post.date}>{day(post.date)}</time>
        <h1>{post.title}</h1>
        <Picture className="post__wide" photo={post.cover} sizes="100vw" />
        <PortableText value={post.body as PortableTextBlock[]} components={parts} />
      </article>
    </main>
  );
}
