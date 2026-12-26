"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { base, config } from "@/lib/config";
import type { Photo } from "@/lib/content";
import { Cv } from "./Cv";

type Go = (href: string, options?: { replace?: boolean }) => void;
type Site = { go: Go; back: () => void; pressed: { current: string }; setNow: (slug: string) => void };

const SiteContext = createContext<Site>(null!);
export const useSite = () => useContext(SiteContext);

const isCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A phone, or a tablet held upright. The same rule is in globals.css. */
export const isNarrow = () => matchMedia("(max-width: 899px) and (min-height: 521px), (max-width: 480px)").matches;
const plain = (path: string) => path.replace(/\/$/, "") || "/";

/** A link to a page of this site: the page you are on fades out first. */
export function To({ href, replace, children, ...rest }: { href: string; replace?: boolean; children: ReactNode; className?: string; "aria-label"?: string; "aria-current"?: "page"; onPointerMove?: (e: React.PointerEvent) => void }) {
  const { go } = useSite();
  return (
    <Link href={href} onNavigate={(e) => { e.preventDefault(); go(href, { replace }); }} {...rest}>
      {children}
    </Link>
  );
}

export function Shell({ children, series, hasJournal, cover }: { children: ReactNode; series: { title: string; slug: string }[]; hasJournal: boolean; cover?: Photo }) {
  const router = useRouter();
  const path = plain(usePathname());
  const page = path === "/" ? "home" : path.startsWith("/work/") ? "series" : path === "/journal" ? "journal" : path.startsWith("/journal/") ? "post" : "other";
  const [grid, setGrid] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [top, setTop] = useState(true);
  const [panel, setPanel] = useState<"" | "menu" | "names">("");
  const [cv, setCv] = useState(false);
  const [now, setNow] = useState(""); // the series that passes the middle of the screen
  const far = useRef<HTMLParagraphElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const pressed = useRef("");
  const steps = useRef(0); // pages opened inside the site, so Back can stay inside it
  const opener = useRef<HTMLElement>(null); // the word that opened the CV, in use again when it is gone
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);

  const leave = useCallback((then: () => void) => {
    clearTimeout(waiting.current);
    if (isCalm()) return then();
    setLeaving(true);
    waiting.current = setTimeout(then, 220);
  }, []);

  // Takes off what lies on top of the page: the CV, or a list on a phone, or a list on the CV.
  const uncover = useCallback((layers = 1) => {
    if (steps.current >= layers) {
      steps.current -= layers - 1; // the last one is counted when the browser is back
      return history.go(-layers);
    }
    history.replaceState(null, "", location.pathname + location.search);
    setCv(false);
    setPanel("");
  }, []);

  const layers = Number(cv) + Number(Boolean(panel));
  const go = useCallback<Go>((href, { replace } = {}) => {
    const same = plain(href.split("#")[0]) === path;
    if (same) return layers ? uncover(layers) : scrollTo({ top: 0, behavior: isCalm() ? "instant" : "smooth" });
    if (!replace) steps.current++;
    leave(() => router[replace ? "replace" : "push"](href));
  }, [layers, leave, path, router, uncover]);

  const back = useCallback(() => {
    if (steps.current > 0) return leave(() => router.back());
    leave(() => router.replace(location.pathname.includes("/journal/") ? "/journal/" : "/"));
  }, [leave, router]);

  // The next page is there.
  useLayoutEffect(() => {
    clearTimeout(waiting.current);
    setLeaving(false);
    setPanel("");
    setCv(location.hash === "#cv");
  }, [path]);

  // Back in the browser closes what lies on top: the CV, or a list on a phone.
  useEffect(() => {
    const arrive = () => {
      setCv(location.hash === "#cv");
      setPanel("");
    };
    const step = () => { steps.current = Math.max(steps.current - 1, 0); arrive(); };
    arrive();
    addEventListener("popstate", step);
    return () => removeEventListener("popstate", step);
  }, []);

  useEffect(() => {
    if (cv) return;
    opener.current?.focus({ preventScroll: true });
    opener.current = null;
  }, [cv]);

  const lay = (address = location.pathname + location.search) => { steps.current++; history.pushState(null, "", address); };
  const openCv = (e: React.MouseEvent<HTMLElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (cv) return panel ? uncover() : undefined;
    opener.current = e.currentTarget;
    if (panel) { history.replaceState(null, "", "#cv"); setPanel(""); }
    else lay("#cv");
    setCv(true);
  };
  const openPanel = (which: "menu" | "names") => {
    if (panel === which) return uncover();
    if (!panel) lay();
    setPanel(which);
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    if (panel || cv) uncover();
    else if (page === "series" || page === "post") back();
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => onKey(e);
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  // How far you are. On the front page the number climbs from the bottom to the middle line. In a series it goes along the bottom.
  useEffect(() => {
    let asked = 0;
    const row = document.querySelector<HTMLElement>("[data-row]");
    const look = () => {
      asked = 0;
      const W = document.documentElement.clientWidth;
      const H = innerHeight;
      const narrow = isNarrow();
      const aside = row && !narrow;
      const room = aside ? row.scrollWidth - row.clientWidth : document.documentElement.scrollHeight - H;
      const gone = room > 1 ? Math.min(Math.max((aside ? row.scrollLeft : scrollY) / room, 0), 1) : 0;
      setTop(page === "home" && scrollY < 40);
      line.current!.style.scale = `${gone} 1`;
      const el = far.current!;
      el.textContent = room > 1 ? `${Math.round(gone * 100)}%` : ""; // nothing to count on a page that fits the screen
      const side = 8;
      const { offsetWidth: w, offsetHeight: h } = el;
      const eighth = side + ((W - side * 2 + 8) / 12) * 7;
      el.style.transform = aside
        ? `translate(${eighth + gone * (W - side - w - eighth)}px, ${H - side - h}px)`
        : `translate(${W - side - w}px, ${H - side - h - gone * (H / 2 - side - h / 2)}px)`;
    };
    const soon = () => { asked ||= requestAnimationFrame(look); };
    look();
    addEventListener("scroll", soon, { passive: true });
    addEventListener("resize", soon);
    row?.addEventListener("scroll", soon, { passive: true });
    return () => {
      cancelAnimationFrame(asked);
      removeEventListener("scroll", soon);
      removeEventListener("resize", soon);
      row?.removeEventListener("scroll", soon);
    };
  }, [path, page, grid]);

  function arrange(next: boolean) {
    if (next === grid) return;
    const down = scrollY > 40;
    leave(() => {
      setGrid(next);
      setLeaving(false);
      requestAnimationFrame(() => {
        if (down) document.querySelector("[data-passing]")?.scrollIntoView({ block: "center", behavior: "instant" });
        else scrollTo({ top: 0, behavior: "instant" });
      });
    });
  }

  const at = (yes: boolean) => (yes ? { "aria-current": "page" as const } : {});
  const links = (inPanel: boolean) => (
    <>
      <To href="/" replace={inPanel} {...at(page === "home" && !cv)}>Work</To>
      {hasJournal && <To href="/journal/" replace={inPanel} {...at((page === "journal" || page === "post") && !cv)}>Journal</To>}
      <a href={`${base}/cv/Mohamed-Yusuf-CV.pdf`} onClick={openCv} {...at(cv)}>CV</a>
      <a href={config.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
      <a href={config.book} target="_blank" rel="noopener noreferrer">Book</a>
    </>
  );
  const is = [
    "app", `is-${page}`, page !== "home" && page !== "journal" && "is-inside",
    page === "home" && grid && "is-grid", page === "home" && top && !cv && "is-top", cv && "is-cv", panel === "menu" && "has-menu", leaving && "is-leaving",
  ].filter(Boolean).join(" ");

  return (
    <SiteContext value={{ go, back, pressed, setNow }}>
      <div className={is}>
        <div className="opening" aria-hidden="true" />

        {/* Twelve columns, as on the rest of the page. The text turns light on a dark photo. */}
        <header className="top">
          <To className="mark" href="/" aria-label={`${config.name}, all work`}>
            M<span><i>ohamed&nbsp;</i></span>Y<span><i>usuf</i></span>
          </To>
          {page === "home" && !cv && (
            <>
              <div className="modes" role="group" aria-label="Layout">
                <button type="button" aria-pressed={!grid} onClick={() => arrange(false)}>List</button>
                <button type="button" aria-pressed={grid} onClick={() => arrange(true)}>Grid</button>
              </div>
              <button type="button" className="names" aria-expanded={panel === "names"} onClick={() => openPanel("names")}>Series</button>
            </>
          )}
          {(cv || page === "series" || page === "post") && <button type="button" className="back" onClick={() => (cv ? uncover(layers) : back())}>Back</button>}
          <nav className="links" aria-label="Main">{links(false)}</nav>
          <button type="button" className="menu" aria-expanded={panel === "menu"} onClick={() => openPanel("menu")}>Menu</button>
          <span className="line" ref={line} aria-hidden="true" />
        </header>

        {/* Phones: the two lists behind the words in the top line */}
        {panel === "menu" && <nav className="panel" aria-label="Menu">{links(true)}</nav>}
        {panel === "names" && (
          <nav className="panel is-names" aria-label="Series">
            {series.map(({ title, slug }) => <To key={slug} href={`/work/${slug}/`} replace {...at(slug === now)}>{title}</To>)}
          </nav>
        )}

        <p className="far" ref={far} aria-hidden="true">0%</p>
        <div className="view" inert={Boolean(panel) || cv}>{children}</div>
        <Cv open={cv} leave={() => uncover()} cover={cover} />
      </div>
    </SiteContext>
  );
}
