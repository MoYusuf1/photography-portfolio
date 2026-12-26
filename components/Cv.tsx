"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { base, config } from "@/lib/config";
import type { Photo } from "@/lib/content";
import { cv } from "@/lib/cv";
import { Picture } from "./Picture";

/** 50–60% stays on one line. */
const whole = (line: string) => line.split(/(\d+–\d+\S*)/).map((part, i) => (i % 2 ? <span className="cv__whole" key={i}>{part}</span> : part));

const SMALLEST = 9; // px. Where even this does not fit, the CV scrolls.

/** The CV lies over the page you are on and looks like a post of the Journal. The PDF is a print of it. */
export function Cv({ open, leave, cover }: { open: boolean; leave: () => void; cover?: Photo }) {
  const [shown, setShown] = useState(open); // it stays a moment longer, to fade out
  const [big, setBig] = useState(false);
  const [small, setSmall] = useState(false);
  const area = useRef<HTMLElement>(null);
  const text = useRef<HTMLElement>(null);
  if (open && !shown) setShown(true);

  useEffect(() => {
    if (open) return;
    const end = setTimeout(() => { setShown(false); setBig(false); }, 230);
    return () => clearTimeout(end);
  }, [open]);

  // The whole CV fits the screen: the text starts at the size of a post and gets smaller until it does.
  useLayoutEffect(() => {
    if (!shown) return;
    const fit = () => {
      const el = text.current!;
      el.style.fontSize = "";
      const full = parseFloat(getComputedStyle(el).fontSize);
      let size = full;
      if (!big) while (size > SMALLEST && el.offsetHeight > area.current!.clientHeight) el.style.fontSize = `${(size -= 0.25)}px`;
      setSmall(size < 11 && size < full);
    };
    fit();
    void document.fonts.ready.then(() => text.current && fit());
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [shown, big]);

  useEffect(() => {
    if (!shown) return;
    const { title } = document;
    const name = () => { document.title = `CV, ${config.name}`; };
    name();
    const again = setTimeout(name, 500); // on a direct link the page sets its own title a moment later
    area.current!.focus({ preventScroll: true });
    return () => { clearTimeout(again); if (document.title === `CV, ${config.name}`) document.title = title; }; // another page has set its own
  }, [shown]);

  if (!shown) return null;

  // A press beside the words goes back. Where they are small, a press on them makes them large, and small again.
  function press(e: React.MouseEvent) {
    const target = e.target as Element;
    if (target.closest("a")) return;
    if (!text.current!.contains(target)) return leave();
    if ((small || big) && !getSelection()?.toString()) setBig(!big);
  }

  return (
    <section className={`cv${open ? "" : " is-closing"}${big ? " is-big" : ""}${small ? " is-small" : ""}`} ref={area} role="dialog" aria-label="CV" tabIndex={-1} onClick={press}>
      {cover && <Picture className="post__cover" photo={{ ...cover, alt: "" }} sizes="42vw" eager crop />}
      <article className="cv__text" ref={text}>
        <header className="cv__head">
          <h1>{config.name}</h1>
          <a className="cv__save" href={`${base}/cv/Mohamed-Yusuf-CV.pdf`} download aria-label="Download the CV as a PDF">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M6.5 9.8 12 15.3l5.5-5.5M4 20.5h16" /></svg>
          </a>
        </header>
        <div className="cv__row">
          <p className="cv__is">{cv.is.map((line) => <span key={line}>{line}</span>)}</p>
          <p className="cv__links">
            <a href={`mailto:${config.email}`}>{config.email}</a>
            <span>
              <a href={`${config.url}/`} onClick={(e) => { e.preventDefault(); leave(); }}>Portfolio</a>{" "}
              <a href={config.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
            </span>
          </p>
        </div>
        {cv.sections.map(({ label, entries }) => (
          <section key={label}>
            {entries.map(({ title, role, year, lines }, i) => (
              <div className="cv__row" key={title}>
                {i === 0 && <h2>{label}</h2>}
                {year && <p className="cv__year">{year}</p>}
                <div className="cv__entry">
                  <h3>{title}{role && <> <span>{role}</span></>}</h3>
                  {lines.map((line) => <p key={line}>{whole(line)}</p>)}
                </div>
              </div>
            ))}
          </section>
        ))}
      </article>
    </section>
  );
}
