(() => {
  const OWNER = "MoYusuf1";
  const REPO = "photography-portfolio";
  const BRANCH = "main";
  const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
  const RAW = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/`;
  const PHOTO_PATH = /^assets\/photos\/[\w-]+\.jpg$/;
  const JPEG_QUALITY = 0.96;
  const KEY_NAME = "photo-site-key";
  const VAULT_PATH = "admin/vault.json";
  const PBKDF2_ITERS = 300000;

  const $ = (id) => document.getElementById(id);
  const signin = $("signin");
  const editor = $("editor");
  const grid = $("grid");
  const drop = $("drop");
  const status = $("status");
  const replaceFile = $("replace-file");

  let key = "";
  let vault = null; // encrypted GitHub key fetched from admin/vault.json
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

  // ------------------------------------------------------------------ crypto vault
  const b64Encode = (bytes) => btoa(String.fromCharCode(...bytes));
  const b64Decode = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));

  async function deriveAesKey(password, salt, iterations = PBKDF2_ITERS) {
    const base = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encryptToken(token, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const aes = await deriveAesKey(password, salt, PBKDF2_ITERS);
    const ct = new Uint8Array(
      await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, new TextEncoder().encode(token))
    );
    return { v: 1, iter: PBKDF2_ITERS, salt: b64Encode(salt), iv: b64Encode(iv), ct: b64Encode(ct) };
  }

  async function decryptToken(vaultObj, password) {
    const aes = await deriveAesKey(password, b64Decode(vaultObj.salt), vaultObj.iter || PBKDF2_ITERS);
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: b64Decode(vaultObj.iv) },
      aes,
      b64Decode(vaultObj.ct)
    );
    return new TextDecoder().decode(plain);
  }

  async function fetchVault() {
    try {
      const res = await fetch(`./vault.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      return data && data.ct && data.salt && data.iv ? data : null;
    } catch {
      return null;
    }
  }

  async function saveVaultToRepo(vaultObj) {
    const content = btoa(`${JSON.stringify(vaultObj, null, 2)}\n`);
    let sha;
    try {
      const existing = await api(`/contents/${VAULT_PATH}?ref=${BRANCH}`);
      sha = existing.sha;
    } catch (err) {
      if (err.code !== 404) throw err;
    }
    await api(`/contents/${VAULT_PATH}`, {
      method: "PUT",
      body: {
        message: "Configure encrypted admin password vault",
        content,
        branch: BRANCH,
        ...(sha ? { sha } : {})
      }
    });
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
    const isSetup = !vault;
    $("setup-key-wrap").hidden = !isSetup;
    $("setup-help").hidden = !isSetup;
    $("key").required = isSetup;
    $("signin-intro").textContent = isSetup
      ? "One-time setup: paste your GitHub key and pick a password. After this, you only need your password."
      : "Enter your password to add or change photos.";
    $("pass-label").textContent = isSetup ? "Choose a password" : "Password";
    $("signin-submit").textContent = isSetup ? "Save password & continue" : "Continue";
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
    const passField = $("pass");
    const keyField = $("key");
    const password = passField.value;

    try {
      if (vault) {
        say("Checking password…");
        try {
          key = await decryptToken(vault, password);
        } catch {
          throw new Error("Wrong password. Try again.");
        }
        await open();
      } else {
        if (password.length < 8) {
          throw new Error("Use a password with at least 8 characters.");
        }
        key = keyField.value.trim();
        say("Checking your key & saving password…");
        await open();
        const encrypted = await encryptToken(key, password);
        await saveVaultToRepo(encrypted);
        vault = encrypted;
      }

      ($("remember").checked ? localStorage : sessionStorage).setItem(KEY_NAME, key);
      passField.value = "";
      keyField.value = "";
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

  // Redrawing at full native resolution strips camera EXIF/GPS without shrinking detail.
  async function prepare(file) {
    const { img, url } = await loadImage(file);
    const w = Math.max(1, img.naturalWidth);
    const h = Math.max(1, img.naturalHeight);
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
  (async () => {
    vault = await fetchVault();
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
})();
