// Prints the CV of the site to public/cv/Mohamed-Yusuf-CV.pdf: npm run cv
// Needs Chrome and a finished build. Set CHROME if Chrome has another name on your computer.
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";

const out = path.resolve("out");
const base = readFileSync(".env.production", "utf8").match(/^NEXT_PUBLIC_BASE=(.*)$/m)?.[1].trim() ?? "";
const file = path.resolve("public/cv/Mohamed-Yusuf-CV.pdf");
const profile = path.resolve("node_modules/.cache/cv-chrome"); // its own profile, so your Chrome can stay open
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };

const server = http.createServer((req, res) => {
  let at = path.join(out, decodeURIComponent(new URL(req.url, "http://x").pathname).slice(base.length));
  if (at.endsWith("/")) at += "index.html";
  if (!at.startsWith(out) || !existsSync(at)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": types[path.extname(at)] ?? "application/octet-stream" }).end(readFileSync(at));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));

const address = `http://127.0.0.1:${server.address().port}${base}/#cv`;
const chrome = spawn(
  process.env.CHROME ?? "google-chrome-stable",
  ["--headless=new", `--user-data-dir=${profile}`, "--no-first-run", "--no-pdf-header-footer", "--virtual-time-budget=4000", `--print-to-pdf=${file}`, address],
  { stdio: "ignore" }
);
const code = await new Promise((done) => {
  chrome.on("exit", done);
  chrome.on("error", () => done(1));
});
server.close();
console.log(code ? "The PDF was not made. Is Chrome installed?" : "public/cv/Mohamed-Yusuf-CV.pdf");
process.exitCode = code ?? 1;
