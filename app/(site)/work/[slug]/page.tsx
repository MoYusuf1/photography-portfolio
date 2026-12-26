import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Row } from "@/components/Row";
import { config } from "@/lib/config";
import { getSeries } from "@/lib/content";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = async () => (await getSeries()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const own = (await getSeries()).find((s) => s.slug === slug);
  if (!own) return {};
  const description = `${own.title}, a series by ${config.name}.`;
  return { title: own.title, description, openGraph: { title: own.title, description, images: [own.photos[0].src] } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const series = await getSeries();
  const at = series.findIndex((s) => s.slug === slug);
  if (at < 0) notFound();
  const next = series.length > 1 ? series[(at + 1) % series.length] : undefined;
  return <Row key={slug} own={series[at]} next={next && { title: next.title, slug: next.slug }} />;
}
