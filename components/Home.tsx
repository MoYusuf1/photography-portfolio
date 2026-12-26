"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { base, config } from "@/lib/config";
import type { Series } from "@/lib/content";
import { Picture } from "./Picture";
import { To, useSite } from "./Shell";

/** The front page: the cover of each series, which is its first photo. */
export function Home({ series }: { series: Series[] }) {
  const router = useRouter();
  const { pressed, setNow } = useSite();
  const list = useRef<HTMLUListElement>(null);
  const tip = useRef<HTMLParagraphElement>(null);
  const [at, setAt] = useState(0); // the series that passes the middle of the screen
  const passing = series[at];

  useEffect(() => {
    let asked = 0;
    const look = () => {
      asked = 0;
      const all = [...list.current!.children];
      const found = all.findIndex((el) => el.getBoundingClientRect().bottom > innerHeight / 2);
      setAt(found < 0 ? all.length - 1 : found);
    };
    const soon = () => { asked ||= requestAnimationFrame(look); };
    look();
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", soon);
    return () => { cancelAnimationFrame(asked); removeEventListener("scroll", soon); removeEventListener("resize", soon); };
  }, []);

  useEffect(() => setNow(passing?.slug ?? ""), [passing?.slug, setNow]);

  useEffect(() => {
    // Back from a series: the photo you pressed is the one in use again.
    if (pressed.current) list.current!.querySelector<HTMLElement>(`a[href="${base}${pressed.current}"]`)?.focus({ preventScroll: true });
    pressed.current = "";
    // Links of the old site: /#cold-light-2
    const old = location.hash.match(/^#(.+)-(\d+)$/);
    if (old && series.some(({ slug }) => slug === old[1])) router.replace(`/work/${old[1]}/#${old[2]}`);
  }, [pressed, router, series]);

  function follow(e: React.PointerEvent) {
    const link = e.pointerType === "mouse" ? (e.target as Element).closest<HTMLElement>("[data-name]") : null;
    tip.current!.classList.toggle("is-on", Boolean(link));
    if (!link) return;
    tip.current!.textContent = link.dataset.name!;
    tip.current!.style.transform = `translate(${e.clientX + 14}px, ${e.clientY - 6}px)`;
  }

  return (
    <>
      <main className="home">
        <h1 className="sr">{config.name}</h1>
        <ul className="works" ref={list} onPointerMove={follow} onPointerLeave={() => tip.current!.classList.remove("is-on")}>
          {series.map(({ title, slug, photos }, i) => (
            <li className="entry" key={slug} data-name={title} data-passing={i === at ? "" : undefined} onClick={() => { pressed.current = `/work/${slug}/`; }}>
              <To href={`/work/${slug}/`}><Picture photo={{ ...photos[0], alt: title }} sizes="(max-width: 899px) 96vw, 33vw" eager={i < 2} crop /></To>
              <p className="entry__name">{title}</p>
              <p className="facts">Series <b>{title}</b></p>
            </li>
          ))}
        </ul>
        <footer className="foot">{config.copyright}</footer>
      </main>

      {/* The line in the middle of the screen tells which series passes. */}
      <div className="passing" aria-hidden="true">
        <p className="passing__count"><b key={passing?.slug}>{passing && `${passing.photos.length} ${passing.photos.length === 1 ? "Photo" : "Photos"}`}</b></p>
        <p className="passing__series">Series <b key={passing?.slug}>{passing?.title}</b></p>
      </div>
      <p className="tip" ref={tip} aria-hidden="true" />
    </>
  );
}
