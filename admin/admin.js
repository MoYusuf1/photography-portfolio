(() => {
  const OWNER = "MoYusuf1";
  const REPO = "photography-portfolio";
  const BRANCH = "main";
  const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
  const RAW = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/`;
  const PHOTO_PATH = /^assets\/photos\/[\w-]+\.jpg$/;
  const MAX_EDGE = 2048;
  const JPEG_QUALITY = 0.86;
  const KEY_NAME = "photo-site-key";

  const $ = (id) => document.getElementById(id);
  const signin = $("signin");
  const editor = $("editor");
  const grid = $("grid");
  const drop = $("drop");
  const status = $("status");
  const replaceFile = $("replace-file");

  let key = "";
  let savedText = "[]"; // photos.json exactly as it was when this page loaded it
  let saved = []; // photos on the site now
  let items = []; // photos as edited here; new ones carry a blob
  let replacingId = null;
  let busy = false;
  let nextId = 1;

  // ------------------------------------------------------------------ helpers
  function say(text, isError = false) {
    status.textContent = text;
    status.classList.toggle("is-error", isError);
  }

  class ApiError extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  }

  async function api(path, { method = "GET", body, raw = false } = {}) {
    let res;
    try {
      res = await fetch(API + path, {
        method,
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${key}`,
          Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28"
        },
        body: body ? JSON.stringify(body) : undefined
      });
    } catch {
      throw new ApiError(0, "Could not reach GitHub. Check your connection and try again.");
    }
    if (!res.ok) {
      const messages = {
        401: "That key did not work. It may be mistyped or expired.",
        403: "That key cannot save photos. It needs Contents: Read and write on photography-portfolio.",
        404: "That key cannot open photography-portfolio. Check that you picked that repository."
      };
      throw new ApiError(res.status, messages[res.status] || `GitHub answered with an error (${res.status}). Try again.`);
    }
    return raw ? res.text() : res.json();
  }

  async function readPhotosFile(ref) {
    try {
      return await api(`/contents/photos.json?ref=${ref}`, { raw: true });
    } catch (err) {
      if (err.code === 404) return "[]";
      throw err;
    }
  }

  const headCommit = async () => (await api(`/git/ref/heads/${BRANCH}`)).object.sha;

  function parsePhotos(text) {
    const list = JSON.parse(text);
    if (!Array.isArray(list)) throw new Error("photos.json is not a list");
    return list.filter((p) => p && PHOTO_PATH.test(p.src) && p.w > 0 && p.h > 0).map(({ src, w, h }) => ({ src, w, h }));
  }

  // ------------------------------------------------------------------ sign in
  const storedKey = () => localStorage.getItem(KEY_NAME) || sessionStorage.getItem(KEY_NAME) || "";

  function forgetKey() {
    key = "";
    localStorage.removeItem(KEY_NAME);
    sessionStorage.removeItem(KEY_NAME);
  }

  function showSignin() {
    editor.hidden = true;
    $("sign-out").hidden = true;
    signin.hidden = false;
  }

  async function open() {
    // An unused blob is never visible on the site. It proves the key can save.
    await api("/git/blobs", { method: "POST", body: { content: "key check", encoding: "utf-8" } });
    await load();
    signin.hidden = true;
    editor.hidden = false;
    $("sign-out").hidden = false;
  }

  async function load() {
    savedText = await readPhotosFile(await headCommit());
    saved = parsePhotos(savedText);
    reset();
  }

  signin.addEventListener("submit", async (e) => {
    e.preventDefault();
    const field = $("key");
    key = field.value.trim();
    say("Checking your key…");
    try {
      await open();
      ($("remember").checked ? localStorage : sessionStorage).setItem(KEY_NAME, key);
      field.value = "";
      say("");
    } catch (err) {
      key = "";
      say(err.message, true);
    }
  });

  $("sign-out").addEventListener("click", () => {
    if (busy || (changes().any && !confirm("Sign out and lose the changes you have not published?"))) return;
    forgetKey();
    saved = [];
    reset();
    showSignin();
    say("Signed out.");
  });

  // ------------------------------------------------------------------ photos
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(`${file.name} could not be opened. Export it as a JPG first.`));
      };
      img.src = url;
    });
  }

  // Redrawing makes a new file, so camera details and location are left behind.
  async function prepare(file) {
    const { img, url } = await loadImage(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    if (!blob) throw new Error(`${file.name} could not be prepared. Try a smaller copy.`);
    const stamp = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    return {
      src: `assets/photos/${stamp}-${crypto.randomUUID().slice(0, 8)}.jpg`,
      w,
      h,
      blob,
      view: URL.createObjectURL(blob)
    };
  }

  async function addFiles(files, replaceId = null) {
    if (busy || !files.length) return;
    setBusy(true);
    const problems = [];
    let done = 0;
    for (const file of files) {
      say(`Preparing ${++done} of ${files.length}…`);
      try {
        const photo = await prepare(file);
        if (replaceId === null) {
          items.push({ id: nextId++, replaced: false, ...photo });
        } else {
          const i = items.findIndex((it) => it.id === replaceId);
          release(items[i]);
          items[i] = { id: replaceId, replaced: Boolean(items[i].replaced || !items[i].blob), ...photo };
        }
      } catch (err) {
        problems.push(err.message);
      }
    }
    setBusy(false);
    say(problems.join(" "), problems.length > 0);
  }

  function release(item) {
    if (item && item.blob) URL.revokeObjectURL(item.view);
  }

  function reset() {
    items.forEach(release);
    items = saved.map((p) => ({ id: nextId++, replaced: false, ...p, view: RAW + p.src }));
    render();
  }

  function move(id, to) {
    const from = items.findIndex((it) => it.id === id);
    if (busy || from < 0 || to < 0 || to >= items.length || to === from) return;
    items.splice(to, 0, ...items.splice(from, 1));
    render();
  }

  // ------------------------------------------------------------------ screen
  function changes() {
    const added = items.filter((it) => it.blob && !it.replaced).length;
    const replaced = items.filter((it) => it.blob && it.replaced).length;
    const kept = items.filter((it) => !it.blob).map((it) => it.src);
    const removed = saved.length - kept.length - replaced;
    const stillInOrder = saved.map((p) => p.src).filter((src) => kept.includes(src));
    const reordered = kept.some((src, i) => src !== stillInOrder[i]);
    const parts = [];
    if (added) parts.push(`${added} new`);
    if (replaced) parts.push(`${replaced} replaced`);
    if (removed) parts.push(`${removed} removed`);
    const after = JSON.stringify(items.map((it) => it.src));
    const any = after !== JSON.stringify(saved.map((p) => p.src));
    if (reordered || (any && !parts.length)) parts.push("new order");
    return { any, text: parts.join(", ") };
  }

  function button(label, text, onClick, disabled = false) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = text;
    el.setAttribute("aria-label", label);
    el.disabled = disabled || busy;
    el.addEventListener("click", onClick);
    return el;
  }

  function tile(item, i) {
    const li = document.createElement("li");
    li.className = "tile";

    const photo = document.createElement("div");
    photo.className = "tile__photo";
    photo.draggable = !busy;
    const img = document.createElement("img");
    img.src = item.view;
    img.alt = `Photo ${i + 1}`;
    img.draggable = false;
    const tag = document.createElement("span");
    tag.className = "tile__tag";
    tag.textContent = item.blob ? `${i + 1} ${item.replaced ? "Replaced" : "New"}` : String(i + 1);
    photo.append(img, tag);

    photo.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", String(item.id));
      e.dataTransfer.effectAllowed = "move";
      li.classList.add("is-dragging");
    });
    photo.addEventListener("dragend", () => li.classList.remove("is-dragging"));
    li.addEventListener("dragover", (e) => {
      e.preventDefault();
      li.classList.add("is-target");
    });
    li.addEventListener("dragleave", () => li.classList.remove("is-target"));
    li.addEventListener("drop", (e) => {
      e.preventDefault();
      e.stopPropagation();
      li.classList.remove("is-target");
      if (e.dataTransfer.files.length) addFiles([...e.dataTransfer.files]);
      else move(Number(e.dataTransfer.getData("text/plain")), i);
    });

    const actions = document.createElement("div");
    actions.className = "tile__actions";
    actions.append(
      button(`Move photo ${i + 1} earlier`, "←", () => move(item.id, i - 1), i === 0),
      button(`Replace photo ${i + 1}`, "Replace", () => {
        replacingId = item.id;
        replaceFile.click();
      }),
      button(`Remove photo ${i + 1}`, "Remove", () => {
        release(item);
        items = items.filter((it) => it !== item);
        render();
      }),
      button(`Move photo ${i + 1} later`, "→", () => move(item.id, i + 1), i === items.length - 1)
    );
    li.append(photo, actions);
    return li;
  }

  function render() {
    grid.replaceChildren(...items.map(tile));
    $("empty").hidden = items.length > 0;
    const { any, text } = changes();
    $("summary").textContent = any ? text : "No changes";
    $("publish").disabled = $("undo").disabled = busy || !any;
    $("files").disabled = busy;
  }

  function setBusy(value) {
    busy = value;
    render();
  }

  // ------------------------------------------------------------------ publish
  const toBase64 = (blob) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = () => reject(new Error("A photo could not be read. Add it again."));
      reader.readAsDataURL(blob);
    });

  // All photos and the list go up as one change, so the site is never half updated.
  async function publish() {
    const photos = items.map(({ src, w, h }) => ({ src, w, h }));
    const text = `${JSON.stringify(photos, null, 2)}\n`;
    const fresh = items.filter((it) => it.blob);
    const file = (path, sha) => ({ path, mode: "100644", type: "blob", sha });

    const uploaded = [];
    for (const it of fresh) {
      say(`Uploading ${uploaded.length + 1} of ${fresh.length}…`);
      const blob = await api("/git/blobs", { method: "POST", body: { content: await toBase64(it.blob), encoding: "base64" } });
      uploaded.push(file(it.src, blob.sha));
    }

    say("Publishing…");
    const parent = await headCommit();
    if ((await readPhotosFile(parent)) !== savedText) {
      throw new Error("Your photos were changed somewhere else. Reload this page, then make your changes again.");
    }
    const base = await api(`/git/commits/${parent}`);
    const keep = new Set(photos.map((p) => p.src));
    const gone = saved.filter((p) => !keep.has(p.src)).map((p) => file(p.src, null));
    const list = await api("/git/blobs", { method: "POST", body: { content: text, encoding: "utf-8" } });
    const tree = await api("/git/trees", {
      method: "POST",
      body: { base_tree: base.tree.sha, tree: [...uploaded, ...gone, file("photos.json", list.sha)] }
    });
    const commit = await api("/git/commits", {
      method: "POST",
      body: { message: `Update photos: ${changes().text}`, tree: tree.sha, parents: [parent] }
    });
    await api(`/git/refs/heads/${BRANCH}`, { method: "PATCH", body: { sha: commit.sha, force: false } });

    savedText = text;
    saved = photos;
    items.forEach((it) => {
      delete it.blob; // the local preview stays on screen until the next reload
      it.replaced = false;
    });
  }

  $("publish").addEventListener("click", async () => {
    if (busy || !changes().any) return;
    setBusy(true);
    try {
      await publish();
      say("Published. Your site updates in about a minute.");
    } catch (err) {
      say(err.code === 422 || err.code === 409 ? "The site changed while you were publishing. Press Publish again." : err.message, true);
    }
    setBusy(false);
  });

  $("undo").addEventListener("click", () => {
    reset();
    say("Changes undone.");
  });

  // ------------------------------------------------------------------ choosing files
  $("files").addEventListener("change", (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    addFiles(files);
  });

  replaceFile.addEventListener("change", (e) => {
    const files = [...e.target.files].slice(0, 1);
    e.target.value = "";
    addFiles(files, replacingId);
  });

  drop.addEventListener("dragover", (e) => {
    e.preventDefault();
    drop.classList.add("is-over");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("is-over");
    addFiles([...e.dataTransfer.files]);
  });

  window.addEventListener("beforeunload", (e) => {
    if (busy || changes().any) e.preventDefault();
  });

  // ------------------------------------------------------------------ start
  key = storedKey();
  if (!key) {
    showSignin();
  } else {
    say("Opening your photos…");
    open()
      .then(() => say(""))
      .catch((err) => {
        if (err.code === 401) forgetKey();
        showSignin();
        say(err.message, true);
      });
  }
})();
