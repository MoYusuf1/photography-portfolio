"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { Series } from "@/lib/content";
import { Picture } from "./Picture";
import { isNarrow, To } from "./Shell";

/** One series: its photos side by side, or one below the other on a phone. */
export function Row({ own, next }: { own: Series; next?: { title: string; slug: string } }) {
  const ref = useRef<HTMLElement>(null);
  const move = useRef<{ step: (by: number) => void; to: (img: HTMLElement) => void }>(null);

  useLayoutEffect(() => {
    const row = ref.current!;
    const photos = [...row.querySelectorAll<HTMLElement>(".series__photo")];
    // Where the row stands when a photo begins in the eighth column, as the first one does
    const place = (img: HTMLElement) => img.offsetLeft - photos[0].offsetLeft;
    const first = photos[Math.min(Math.max(Number(location.hash.slice(1)) || 1, 1), photos.length) - 1];
    if (isNarrow()) scrollTo({ top: first === photos[0] ? 0 : first.offsetTop - 60, behavior: "instant" });
    else row.scrollLeft = place(first);
    // One moment later, when the menu of a phone no longer covers the page
    const focus = requestAnimationFrame(() => row.focus({ preventScroll: true }));

    // The wheel moves the row sideways, softly.
    let aim: number | undefined;
    let at = 0;
    let frame = 0;
    const glide = () => {
      if (aim === undefined) return;
      at += (aim - at) * (matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.13);
      if (Math.abs(aim - at) < 0.5) at = aim;
      row.scrollLeft = at;
      if (at === aim) aim = undefined;
      else frame = requestAnimationFrame(glide);
    };
    const moveTo = (x: number) => {
      const resting = aim === undefined;
      if (resting) at = row.scrollLeft;
      aim = Math.min(Math.max(x, 0), row.scrollWidth - row.clientWidth);
      if (resting) glide();
    };
    const step = (by: number) => {
      const now = aim ?? row.scrollLeft;
      const places = photos.map(place);
      moveTo(by > 0 ? (places.find((x) => x > now + 4) ?? Infinity) : (places.findLast((x) => x < now - 4) ?? 0));
    };
    move.current = { step, to: (img) => (Math.abs(place(img) - row.scrollLeft) < 8 ? step(1) : moveTo(place(img))) };

    const wheel = (e: WheelEvent) => {
      if (isNarrow() || e.ctrlKey) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return void (aim = undefined);
      e.preventDefault();
      moveTo((aim ?? row.scrollLeft) + e.deltaY * (e.deltaMode ? 32 : 1));
    };
    const hold = () => { aim = undefined; };
    row.addEventListener("wheel", wheel, { passive: false });
    row.addEventListener("pointerdown", hold);
    return () => { cancelAnimationFrame(focus); cancelAnimationFrame(frame); row.removeEventListener("wheel", wheel); row.removeEventListener("pointerdown", hold); };
  }, [own.slug]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isNarrow() || document.querySelector(".cv, .panel")) return;
      const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!by) return;
      e.preventDefault();
      move.current?.step(by);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  return (
    <main
      className="series"
      ref={ref}
      data-row
      tabIndex={-1}
      aria-label={own.title}
      // A press on a photo brings it to the front, or the next one if it is there already.
      onClick={(e) => { const img = (e.target as Element).closest<HTMLElement>(".series__photo"); if (img && !isNarrow()) move.current?.to(img); }}
    >
      <h1 className="series__about facts">Series <b>{own.title}</b></h1>
      {own.photos.map((photo, i) => <Picture key={photo.src} className="series__photo" photo={photo} sizes="(max-width: 899px) 96vw, 31vw" eager={i < 3} />)}
      {next && (
        <To className="series__next" href={`/work/${next.slug}/`} replace>
          <span>Next series</span>
          <div>Series <b>{next.title}</b></div>
        </To>
      )}
    </main>
  );
}
