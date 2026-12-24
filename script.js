(() => {
  const config = window.PORTFOLIO_CONFIG;
  const $ = (id) => document.getElementById(id);
  const all = (selector, from = document) => [...from.querySelectorAll(selector)];
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 991px) and (max-aspect-ratio: 1/1)"); // two columns, not five
  const EASE = "cubic-bezier(0.645, 0.045, 0.355, 1)";
  const OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));

  // --------------------------------------------------------------------------
  // 1. Details from config.js
  // --------------------------------------------------------------------------
  document.title = config.pageTitle;
  all("[data-book]").forEach((a) => (a.href = config.booking.appointmentUrl));
  all("[data-email]").forEach((a) => (a.href = `mailto:${config.email}`));
  all("[data-copyright]").forEach((p) => (p.textContent = config.copyright));

  // --------------------------------------------------------------------------
  // 2. Opening: the logo's M and Y fly out to become the first letters of the name
  // --------------------------------------------------------------------------
  const LOGO = { x: 240, y: 398, w: 773, h: 503 };
  // Each letter twice, point for point: as cut in the logo, and as drawn in the font (1000 units to the em).
  // Mixing the two lists closes the gap in the M and grows the arm of the Y.
  const LETTERS = {
    M: {
      logo: "M248 398L396 398L527 639L655 398L799 398L799 400C778 402.5 762.2 410 751.6 422.1C741 434.2 735.5 451 735 472L735 609C709 579 680 551 649 526L649 445L488 756L332 466L332 704C333 736 339.5 760.8 352 778.2C364.5 795.8 383 806 408 809L408 811L240 811L240 809C265 806 283 795.8 294.9 778.2C306.8 760.8 312.5 736 313 704L313 472C312.5 451 307 434.2 296.2 422.1C285.5 410 269.5 402.5 248 400ZM650 666C657.5 675.3 665.5 684.5 673.1 694C690.8 716 706 739.3 706 768C706 774.8 706 781.7 706 788.5C706 795.3 706 802.2 706 809L706 811L586 811L586 809C600.3 807.3 612.2 803.1 621.8 796.2C631.1 789.5 638.2 780.4 642.9 768.7C647.6 757 650 742.8 650 726Z",
      font: "M-4 -750L236 -750L480 -185L724 -750L911 -750L911 -740C889.7 -740 871.7 -733.7 857 -721C842.3 -708.3 835.7 -691 837 -669L868.8 -300C816.8 -320 764.7 -340 712.7 -360L689 -627L411 14L131 -628L84 -102C81.3 -75.3 89 -53.7 107 -37C125 -20.3 147 -11.3 173 -10L173 0L-27 0L-27 -10C-1.7 -11.3 19.7 -20.7 37 -38C54.3 -55.3 64.3 -77 67 -103L117 -656C104.3 -682 88.5 -702.5 69.5 -717.5C50.5 -732.5 26 -740 -4 -740ZM709.2 -400C761.2 -380 813.3 -360 865.3 -340C872.9 -252.3 880.4 -164.7 888 -77C891.3 -54.3 902.2 -37.3 920.5 -26C938.8 -14.7 957 -9 975 -9L975 0L665 0L665 -9C676.3 -9 688 -11.7 700 -17C712 -22.3 721.8 -30 729.5 -40C737.2 -50 740 -61.7 738 -75Z"
    },
    Y: {
      logo: "M622 519C623.4 519.9 624.7 520.9 626.1 521.8C638.2 530.4 649.9 539.4 661.3 548.9C675.1 560.5 688.4 572.7 701.1 585.6C734.6 619.7 764.3 658.5 791 702L888 545C898 528 903 509.2 899.8 494.1C896.5 479 885 467.5 862 465L862 463L1013 463L1013 465C990 468.5 971.2 478 954.8 492.2C938.2 506.5 924 525.5 910 548L804 718L804 822C804.5 845 810.5 863.2 821.5 876.2C832.1 888.7 847.2 896.4 866.6 898.7C867.4 898.8 868.2 898.9 869 899L869 901L653 901L653 899C653.8 898.9 654.6 898.8 655.4 898.7C674.3 896.4 689.2 888.7 699.6 876.2C710.5 863.2 716.5 845 717 822L717 768C717 734.2 696.3 697.9 660.9 654.3C652.8 644.3 643.8 633.8 634.2 623C623.2 610.7 611.4 597.8 598.8 584.2C596.5 581.8 594.3 579.4 592 577Z",
      font: "M312 -750C312 -746.7 312 -743.3 312 -740C275.3 -740 252.8 -729.5 244.5 -708.5C236.2 -687.5 242.3 -662.7 263 -634C306.3 -575.3 349.7 -516.7 393 -458L514 -621C539.3 -655.7 549 -684.2 543 -706.5C537 -728.8 514 -740 474 -740L474 -750L664 -750L664 -740C641.3 -738.7 621.2 -728.7 603.5 -710C585.8 -691.3 565.7 -667 543 -637L403 -448L403 -90C403 -66.7 410.3 -47.5 425 -32.5C439.7 -17.5 458.3 -10 481 -10C481.7 -10 482.3 -10 483 -10L484 0L175 0L176 -10C176.7 -10 177.3 -10 178 -10C202 -10 221.3 -17.3 236 -32C250.7 -46.7 258 -66 258 -90L258 -430C188 -520.7 118 -611.3 48 -702C39.3 -713.3 29.2 -722.5 17.5 -729.5C5.8 -736.5 -8.7 -740 -26 -740C-26.3 -743.3 -26.7 -746.7 -27 -750Z"
    }
  };
  const isNumber = (part) => !Number.isNaN(+part);

  // Splits each word into its first letter and the rest. Splitting loses the font's own
  // spacing between the two, so that is measured first and put back.
  function splitName() {
    const name = $("name");
    name.textContent = config.name;
    const text = name.firstChild;
    const size = parseFloat(getComputedStyle(name).fontSize);
    const left = (i) => {
      const range = document.createRange();
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      return range.getBoundingClientRect().left;
    };
    let start = 0;
    const words = config.name.split(" ").map((word) => {
      const step = word.length > 1 ? left(start + 1) - left(start) : 0;
      start += word.length + 1;
      const el = document.createElement("span");
      el.className = "name__word";
      el.innerHTML = '<span class="name__cap"></span><span class="name__rest"></span>';
      el.children[0].textContent = word[0];
      el.children[1].textContent = word.slice(1);
      return { el, step };
    });
    name.setAttribute("aria-label", config.name);
    name.replaceChildren(...words.flatMap(({ el }, i) => (i ? [" ", el] : [el])));
    words.forEach(({ el, step }) => {
      const [cap, rest] = el.children;
      if (step) rest.style.marginLeft = `${(step - cap.getBoundingClientRect().width) / size}em`;
    });
    return words.map(({ el }) => el);
  }

  // Where the font starts drawing a letter: its left edge and the line it stands on.
  function penOf(cap) {
    const mark = document.createElement("i");
    mark.style.display = "inline-block";
    cap.append(mark);
    const y = mark.getBoundingClientRect().bottom;
    mark.remove();
    return { x: cap.getBoundingClientRect().left, y, scale: parseFloat(getComputedStyle(cap).fontSize) / 1000 };
  }

  // One letter that can be drawn anywhere between its logo shape and its font shape.
  function makeFlyer(char, layer) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", "flyer");
    layer.append(path);
    const [logo, font] = ["logo", "font"].map((kind) => {
      const parts = LETTERS[char][kind].match(/[A-Z]|-?[\d.]+/g);
      const numbers = parts.filter(isNumber).map(Number);
      const range = (list) => [Math.min(...list), Math.max(...list)];
      const [left, right] = range(numbers.filter((_, i) => i % 2 === 0));
      const [top, bottom] = range(numbers.filter((_, i) => i % 2));
      const middle = { x: (left + right) / 2, y: (top + bottom) / 2, h: bottom - top };
      // The shape alone, around its own middle and one unit high.
      const shape = numbers.map((n, i) => (n - (i % 2 ? middle.y : middle.x)) / middle.h);
      return { parts, shape, middle };
    });
    return {
      path,
      // Where the shape stands on the screen, for a place { x, y, scale }.
      logoAt: (at) => ({ x: at.x + logo.middle.x * at.scale, y: at.y + logo.middle.y * at.scale, h: logo.middle.h * at.scale }),
      fontAt: (at) => ({ x: at.x + font.middle.x * at.scale, y: at.y + font.middle.y * at.scale, h: font.middle.h * at.scale }),
      draw(change, { x, y, h }) {
        let i = 0;
        const d = logo.parts.map((part) => {
          if (!isNumber(part)) return part;
          const n = mix(logo.shape[i], font.shape[i], change) * h + (i % 2 ? y : x);
          i += 1;
          return n.toFixed(2);
        });
        path.setAttribute("d", d.join(" "));
      }
    };
  }

  const mix = (from, to, t) => from + (to - from) * t;
  const part = (t, from, to) => clamp((t - from) / (to - from), 0, 1); // the stretch from..to of a timeline, as 0..1
  // Starts gently and settles slowly.
  const glide = (t) => {
    const k = 1 - (1 - t) ** 1.45;
    return k * k * k * (k * (k * 6 - 15) + 10);
  };
  const settle = (t) => 1 - (1 - t) ** 3;

  let lift;
  const lifted = new Promise((done) => (lift = done)); // when the rest of the page may appear

  async function opening() {
    const load = document.fonts.load("100px Gloock", config.name).then((faces) => faces.length > 0);
    const fonts = Promise.race([load.catch(() => false), wait(2500)]);
    const plain = calm.matches || location.hash || scrollY > 10 || document.hidden;
    if (plain) {
      await fonts;
      splitName();
      root.classList.add("is-open");
      lift();
      return;
    }

    const layer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    layer.setAttribute("class", "opening");
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    const flyers = ["M", "Y"].map((char) => makeFlyer(char, layer));

    let over = false;
    const finish = () => {
      if (over) return;
      over = true;
      removeEventListener("resize", finish);
      removeEventListener("scroll", finish);
      root.classList.add("is-open");
      lift();
      all(".name__cap, .name__rest").forEach((el) => el.removeAttribute("data-flying"));
      all(".name__rest").forEach((el) => (el.style.transform = el.style.maskImage = ""));
      layer.remove();
    };
    // Draws every frame until the time is up. A few slow frames delay the motion instead of making it
    // jump, but never by more than 300 ms in all.
    let spare = 300;
    const play = (duration, draw) =>
      new Promise((done) => {
        let time = 0;
        let last;
        const step = (now) => {
          if (over) return done();
          const gap = now - (last ?? now);
          const delay = Math.min(spare, Math.max(0, gap - 34));
          spare -= delay;
          time = Math.min(duration, time + gap - delay);
          last = now;
          draw(time);
          if (time < duration) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });

    try {
      // The two halves of the logo slide together.
      const width = Math.min(innerWidth * 0.5, innerHeight * 0.62, 460);
      const scale = width / LOGO.w;
      const at = { x: (innerWidth - width) / 2 - LOGO.x * scale, y: (innerHeight - LOGO.h * scale) / 2 - LOGO.y * scale, scale };
      const starts = flyers.map((flyer) => flyer.logoAt(at));
      const together = play(720, (time) =>
        flyers.forEach((flyer, i) => {
          const t = time / 720;
          const away = (1 - settle(t)) * width * (i ? 0.3 : -0.3);
          flyer.path.style.opacity = Math.min(1, t * 2.2);
          flyer.draw(0, { ...starts[i], x: starts[i].x + away });
        })
      );
      const [ready] = await Promise.all([fonts, together]);
      const words = splitName();
      const known = words.length === 2 && words.every((word, i) => word.children[0].textContent === "MY"[i]);
      if (!ready || !known) return;

      // Then each half turns into its letter on the way up, and the rest of the word unrolls behind it.
      addEventListener("resize", finish);
      addEventListener("scroll", finish);
      const pens = words.map((word) => penOf(word.children[0]));
      const stacked = pens[1].y - pens[0].y > 1; // the name is in two lines
      const letters = words.map((word, i) => {
        const [cap, rest] = word.children;
        const pen = pens[i];
        cap.dataset.flying = rest.dataset.flying = "";
        const box = rest.getBoundingClientRect();
        rest.style.transformOrigin = `${pen.x - box.left}px ${pen.y - box.top}px`;
        return { flyer: flyers[i], rest, pen, start: starts[i], end: flyers[i].fontAt(pen), late: stacked ? i * 130 : 0 }; // on two lines, the Y waits for the M to clear
      });
      const draw = (time) =>
        letters.forEach(({ flyer, rest, pen, start, end, late }) => {
          const move = glide(part(time, late, late + 1250));
          const change = glide(part(time, late, late + 1100));
          const spot = { x: mix(start.x, end.x, move), y: mix(start.y, end.y, move), h: mix(start.h, end.h, move) };
          flyer.draw(change, spot);
          // The rest of the word stays attached to its letter.
          const size = spot.h / end.h;
          const dx = spot.x - (end.x - pen.x) * size - pen.x;
          const dy = spot.y - (end.y - pen.y) * size - pen.y;
          rest.style.transform = `translate(${dx}px, ${dy}px) scale(${size})`;
          const shown = settle(part(time, late + 640, late + 1900));
          const edge = shown * 135;
          rest.style.maskImage = `linear-gradient(90deg, #000 ${edge - 35}%, transparent ${edge}%)`;
        });
      draw(0);
      root.classList.add("is-open");
      setTimeout(lift, 850);
      await play(1900 + letters[1].late, draw);
    } finally {
      finish();
    }
  }

  // --------------------------------------------------------------------------
  // 3. Photos (photos.json) in uneven columns, or empty frames until there are some
  // --------------------------------------------------------------------------
  const PHOTO_PATH = /^assets\/photos\/[\w-]+\.jpg$/;
  // Greys of the empty frames. One list per column.
  const GREYS = [
    ["#262626", "#a3a3a3", "#d9d9d9", "#737373"],
    ["#d4d4d4", "#404040", "#8c8c8c", "#e5e5e5"],
    ["#525252", "#dcdcdc", "#2e2e2e", "#b8b8b8"],
    ["#c9c9c9", "#262626", "#999999", "#404040"],
    ["#1f1f1f", "#cfcfcf", "#808080", "#e3e3e3"]
  ];
  // Wide windows fill from the middle out, because the outer columns run off the sides.
  const WIDE_FILL = [2, 1, 3, 0, 4];
  const FEW_FILL = [1, 0, 2]; // three big columns, until there are eight photos
  const NARROW_FILL = [0, 1];
  // How far each column drifts between the top and the end of the page, in pixels on a 1440 wide window.
  const DRIFT = [100, -120, 190, -80, 120];
  const FEW_DRIFT = [60, -70, 120];
  const wall = $("photos");
  let photos = [];
  let tiles = []; // one per photo

  async function loadPhotos() {
    try {
      const res = await fetch("./photos.json", { cache: "no-cache" });
      if (!res.ok) return [];
      const list = await res.json();
      return list
        .filter((p) => p && PHOTO_PATH.test(p.src) && p.w > 0 && p.h > 0)
        .map((p, i) => ({ src: `./${p.src}`, w: p.w, h: p.h, alt: `Photo ${i + 1} by ${config.name}` }));
    } catch {
      return [];
    }
  }

  function makeTile(photo, i) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.style.setProperty("--ratio", photo.w / photo.h);
    tile.setAttribute("aria-label", `Open photo ${i + 1}`);
    const img = new Image();
    img.decoding = "async";
    img.loading = i < 5 ? "eager" : "lazy";
    img.alt = photo.alt;
    img.src = photo.src;
    tile.append(img);
    tile.addEventListener("click", () => visit(`#photo-${i + 1}`));
    return tile;
  }

  // Until there are photos, plain grey frames take their place, four to a column.
  function useEmptyFrames() {
    const fill = narrow.matches ? NARROW_FILL : WIDE_FILL;
    photos = Array.from({ length: fill.length * 4 }, (_, i) => {
      const grey = GREYS[fill[i % fill.length]][Math.floor(i / fill.length)];
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="2000"><rect width="100%" height="100%" fill="${grey}"/></svg>`;
      return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, w: 3, h: 4, alt: `Empty frame ${i + 1}` };
    });
    usePhotos();
  }

  function usePhotos() {
    tiles = photos.map(makeTile);
    buildStrip();
    buildWall();
  }

  function buildWall() {
    const few = !narrow.matches && tiles.length < 8;
    const fill = narrow.matches ? NARROW_FILL : few ? FEW_FILL : WIDE_FILL;
    const columns = fill.map(() => []);
    // On phones the last photo always goes right: that column starts higher, so it has the room.
    const last = narrow.matches ? tiles.length - 1 : 0;
    tiles.forEach((tile, i) => columns[last && i === last ? 1 : fill[i % fill.length]].push(tile));
    wall.classList.toggle("is-few", few);
    wall.replaceChildren(
      ...columns.filter((column) => column.length).map((column, x) => {
        const el = document.createElement("div");
        el.className = "col";
        column.forEach((tile, y) => {
          tile.style.setProperty("--delay", `${Math.min((x + y) * 65, 340)}ms`);
          if (!tile.classList.contains("is-in")) lifted.then(() => seen.observe(tile));
        });
        el.append(...column);
        return el;
      })
    );
    drift();
  }

  const seen = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        seen.unobserve(target);
        target.classList.add("is-in");
      }),
    { rootMargin: "0px 0px 60px" }
  );

  function drift() {
    const still = narrow.matches || calm.matches;
    const done = clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight), 0, 1) * Math.min(1, innerWidth / 1440);
    const far = wall.classList.contains("is-few") ? FEW_DRIFT : DRIFT;
    [...wall.children].forEach((column, i) => {
      column.style.transform = still ? "" : `translateY(${(far[i] * done).toFixed(1)}px)`;
    });
  }

  // --------------------------------------------------------------------------
  // 4. Pop-ups. Each has an address (#cv, #photo-3), so Back closes it
  //    and a link to it works.
  // --------------------------------------------------------------------------
  const cv = $("cv");
  const gallery = $("gallery");
  const page = $("cv-page");
  const pageArea = $("cv-scroll");
  const popups = [cv, gallery];
  let goingBack = false;

  function visit(hash) {
    history.pushState({ popup: true }, "", hash);
    route();
  }

  function leave() {
    if (goingBack) return;
    if (history.state?.popup) {
      goingBack = true;
      history.back();
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      route();
    }
  }

  function route() {
    if (location.hash === "#resume") history.replaceState(history.state, "", "#cv"); // the old address still works
    const number = Number(location.hash.match(/^#photo-(\d+)$/)?.[1]);
    const wanted = location.hash === "#cv" ? cv : photos[number - 1] && gallery;
    popups.forEach((popup) => popup !== wanted && hide(popup));
    if (!wanted) return;
    gliding = false;
    const fresh = !wanted.open || wanted.classList.contains("is-closing");
    wanted.classList.remove("is-closing");
    if (!popups.some((p) => p.open)) root.style.setProperty("--bar", `${innerWidth - root.clientWidth}px`);
    if (!wanted.open) wanted.showModal();
    if (wanted === gallery) showPhoto(number - 1, fresh);
    if (wanted === cv && fresh) {
      page.classList.remove("is-big");
      pageArea.scrollTo(0, 0);
    }
  }

  async function hide(popup) {
    if (!popup.open || popup.classList.contains("is-closing")) return;
    popup.classList.add("is-closing");
    if (popup === gallery) shrinkPhoto();
    if (!calm.matches) {
      const running = popup.getAnimations({ subtree: true }).map((a) => a.finished);
      await Promise.race([Promise.allSettled(running), wait(900)]);
    }
    if (!popup.classList.contains("is-closing")) return; // opened again meanwhile
    popup.close();
    popup.classList.remove("is-closing");
    if (popup === gallery && usedKeys) tiles[current].focus({ preventScroll: true });
  }

  popups.forEach((popup) => {
    popup.addEventListener("cancel", (e) => {
      e.preventDefault();
      leave();
    });
    // Browsers may close a pop-up themselves, for example on a second Escape.
    popup.addEventListener("close", () => {
      const own = popup === gallery ? /^#photo-/ : /^#cv$/;
      if (!popup.classList.contains("is-closing") && own.test(location.hash)) leave();
    });
  });

  document.addEventListener("click", (e) => {
    const link = e.target.closest?.("[data-open], [data-close]");
    // Pressed beside the CV page, but not on its scrollbar.
    if (e.target === cv || e.target.matches?.(".cv__bar") || (e.target === pageArea && e.clientX < pageArea.clientWidth)) leave();
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (link.dataset.open) visit(`#${link.dataset.open}`);
    else leave();
  });

  // On phones, a tap zooms the CV in to reading size at that spot, and out again.
  page.addEventListener("click", (e) => {
    if (innerWidth > 700 || e.target.closest("a")) return;
    const at = page.getBoundingClientRect();
    const x = (e.clientX - at.left) / at.width;
    const y = (e.clientY - at.top) / at.height;
    page.classList.toggle("is-big");
    const now = page.getBoundingClientRect();
    pageArea.scrollBy({ left: now.left + x * now.width - e.clientX, top: now.top + y * now.height - e.clientY, behavior: "instant" });
  });

  // --------------------------------------------------------------------------
  // 5. Gallery
  // --------------------------------------------------------------------------
  const stage = $("gallery-stage");
  const strip = $("gallery-strip");
  let current = 0;
  let usedKeys = false;

  function buildStrip() {
    strip.replaceChildren(
      ...photos.map((photo, i) => {
        const thumb = document.createElement("button");
        thumb.type = "button";
        thumb.className = "thumb";
        thumb.setAttribute("aria-label", `Photo ${i + 1}`);
        thumb.addEventListener("click", () => goTo(i));
        const img = new Image();
        img.loading = "lazy"; // loads once it shows in the row, so a phone never gets them all at once
        img.alt = "";
        img.src = photo.src;
        thumb.append(img);
        return thumb;
      })
    );
    gallery.classList.toggle("is-single", photos.length < 2);
  }

  function goTo(i) {
    const next = (i + photos.length) % photos.length;
    if (next === current) return;
    history.replaceState(history.state, "", `#photo-${next + 1}`);
    showPhoto(next, false, i > current ? 1 : -1);
  }

  function showPhoto(i, fresh, direction = i > current ? 1 : -1) {
    const photo = photos[i];
    const old = [...stage.children];
    if (!fresh && i === current && old.length) return;
    current = i;

    const img = new Image();
    img.alt = photo.alt;
    img.draggable = false;
    img.style.setProperty("--ratio", photo.w / photo.h);
    img.src = photo.src;
    stage.append(img);
    const leaving = fresh ? null : old.pop();
    old.forEach((el) => el.remove());

    galleryGlass.wake(1300);
    if (fresh) usedKeys = false;
    if (fresh) growPhoto(img);
    else if (calm.matches) leaving?.remove();
    else {
      img.animate(
        [
          { clipPath: direction > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)", transform: `translateX(${direction * 14}%)` },
          { clipPath: "inset(0)", transform: "none" }
        ],
        { duration: 800, easing: EASE }
      );
      leaving
        ?.animate(
          [{ transform: leaving.style.transform || "none" }, { transform: `translateX(${direction * -22}%)`, opacity: 0 }],
          { duration: 700, easing: EASE, fill: "forwards" }
        )
        .finished.then(() => leaving.remove(), () => {});
    }

    const now = $("gallery-now");
    now.textContent = i + 1;
    $("gallery-all").textContent = photos.length;
    $("gallery-said").textContent = `Photo ${i + 1} of ${photos.length}`;
    if (!fresh && !calm.matches) {
      now.animate([{ opacity: 0, transform: `translateY(${direction * 45}%)` }, { opacity: 1, transform: "none" }], {
        duration: 600,
        easing: OUT
      });
    }

    strip.classList.toggle("is-still", fresh);
    [...strip.children].forEach((thumb, n) => {
      thumb.toggleAttribute("aria-current", false);
      if (n === i) thumb.setAttribute("aria-current", "true");
    });
    // Small photos sit 52px apart, and the current one is 78px wide.
    strip.scrollTo({
      left: strip.firstChild.offsetLeft + i * 52 + 39 - strip.clientWidth / 2,
      behavior: fresh || calm.matches ? "instant" : "smooth"
    });
  }

  // The photo grows out of its place on the page, and goes back there on close.
  function pathTo(i, img) {
    const from = tiles[i].getBoundingClientRect();
    const to = img.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${from.width / to.width})`;
  }

  function bringIntoView(i) {
    const box = tiles[i].getBoundingClientRect();
    tiles[i].classList.add("is-in");
    if (box.bottom > 80 && box.top < innerHeight - 80) return;
    scrollTo({ top: scrollY + box.top + box.height / 2 - innerHeight / 2, behavior: "instant" });
    drift();
  }

  function growPhoto(img) {
    if (calm.matches) return;
    bringIntoView(current);
    img.animate([{ transform: pathTo(current, img) }, { transform: "none" }], { duration: 750, easing: EASE });
  }

  function shrinkPhoto() {
    const img = stage.lastElementChild;
    bringIntoView(current);
    if (calm.matches || !img) return;
    const dragged = img.style.transform;
    img.style.transform = "";
    img.animate([{ transform: dragged || "none" }, { transform: pathTo(current, img) }], {
      duration: 620,
      easing: EASE,
      fill: "forwards"
    });
  }

  // --------------------------------------------------------------------------
  // 6. Glass (glass.js): one bar on the page, one in the gallery
  // --------------------------------------------------------------------------

  // Words and the logo as pictures, so the glass can bend them too. Each is drawn once per size.
  const pictures = new Map();
  function pictureOf(el) {
    const { left, top, width, height } = el.getBoundingClientRect();
    const { fontSize, fontWeight, fontFamily, color } = getComputedStyle(el);
    const size = parseFloat(fontSize);
    const room = size * 0.3; // for the parts of letters that stick out
    const box = new DOMRect(left - room, top - room, width + 2 * room, height + 2 * room);
    const key = [el.textContent, fontSize, Math.round(width)].join();
    if (!pictures.has(key)) {
      const picture = document.createElement("canvas");
      picture.width = Math.ceil(box.width * 2);
      picture.height = Math.ceil(box.height * 2);
      const pen = picture.getContext("2d");
      pen.scale(2, 2);
      pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      pen.fillStyle = color;
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText("M");
      pen.fillText(el.textContent, room, room + (height + up - down) / 2);
      pictures.set(key, picture);
    }
    return { img: pictures.get(key), box };
  }

  const logo = new Image();
  logo.src = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="773" height="503" viewBox="240 398 773 503" fill="#f7f0e5">${$("logo-m").innerHTML}${$("logo-y").innerHTML}</svg>`
  )}`;

  const onPage = (near) => {
    const close = (el) => near(el.getBoundingClientRect());
    return [
      ...all(".name__cap:not([data-flying]), .name__rest:not([data-flying]), [data-copyright]").filter(close).map(pictureOf),
      ...all(".foot__logo").filter(close).map((el) => ({ img: logo, box: el.getBoundingClientRect() })),
      ...tiles.filter(close).map((tile) => {
        const img = tile.firstElementChild;
        return { img, box: img.getBoundingClientRect(), clip: tile.getBoundingClientRect(), alpha: +getComputedStyle(tile).opacity, photo: true };
      })
    ];
  };

  const onStage = () =>
    [...stage.children].map((img) => {
      const box = img.getBoundingClientRect();
      const { opacity, clipPath } = getComputedStyle(img);
      const cut = clipPath.startsWith("inset(") ? clipPath.slice(6, -1).split(" ").map(parseFloat) : [0];
      const right = cut[1] ?? cut[0];
      const left = cut[3] ?? right;
      const clip = { left: box.left + (box.width * left) / 100, top: box.top, width: (box.width * (100 - left - right)) / 100, height: box.height };
      return { img, box, clip, alpha: +opacity, photo: true };
    });

  // The focus ring is only for people who use the Tab key, not for a mouse or a finger.
  root.classList.add("by-pointer");
  addEventListener("pointerdown", () => root.classList.add("by-pointer"), true);
  addEventListener("keydown", (e) => e.key === "Tab" && root.classList.remove("by-pointer"), true);

  const glass = window.makeGlass || (() => ({ wake() {} })); // the site works without glass.js too
  glass($("bar"), onPage);
  const galleryGlass = glass($("gallery-bar"), (near) => [
    ...onPage(near),
    { fill: "#0e0e0e", alpha: +getComputedStyle(gallery, "::before").opacity },
    ...onStage()
  ]);

  $("gallery-prev").addEventListener("click", () => goTo(current - 1));
  $("gallery-next").addEventListener("click", () => goTo(current + 1));
  gallery.addEventListener("keydown", (e) => {
    usedKeys = true;
    const move = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: photos.length - 1 }[e.key];
    if (move === undefined) return;
    e.preventDefault();
    goTo(move);
  });

  // Swipe sideways for the next photo. Swipe down, or press, to go back to the page. Pinch still zooms.
  let drag = null;
  stage.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary && !drag?.axis) drag = null; // two fingers are for zooming
    if (!e.isPrimary || e.button || (window.visualViewport?.scale ?? 1) > 1.02) return;
    drag = { x: e.clientX, y: e.clientY, img: stage.lastElementChild, axis: "" };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      stage.setPointerCapture(e.pointerId);
    }
    galleryGlass.wake();
    const down = Math.max(0, dy);
    drag.img.style.transform =
      drag.axis === "x" ? `translateX(${dx}px)` : `translateY(${down}px) scale(${1 - Math.min(down, 500) / 1400})`;
  });
  const drop = (e) => {
    if (!drag || !e.isPrimary) return;
    const { x, y, img, axis } = drag;
    drag = null;
    const dx = e.clientX - x;
    if (e.type === "pointerup" && axis === "x" && Math.abs(dx) > 60 && photos.length > 1) return goTo(current + (dx < 0 ? 1 : -1));
    if (e.type === "pointerup" && axis === "y" && e.clientY - y > 90) return leave();
    if (e.type === "pointerup" && !axis) return leave(); // pressed the photo, or beside it
    if (img.style.transform) {
      img.animate([{ transform: img.style.transform }, { transform: "none" }], { duration: 450, easing: OUT });
      img.style.transform = "";
    }
  };
  stage.addEventListener("pointerup", drop);
  stage.addEventListener("pointercancel", drop);

  // --------------------------------------------------------------------------
  // 7. Scrolling. Softens the mouse wheel. Touch, keys and the scrollbar stay as they are.
  // --------------------------------------------------------------------------
  let gliding = false;
  let goal = 0;

  function glideTo(y) {
    goal = clamp(y, 0, root.scrollHeight - innerHeight);
    if (gliding) return;
    gliding = true;
    let at = scrollY;
    let set = scrollY;
    let last = performance.now();
    requestAnimationFrame(function step(now) {
      if (!gliding || Math.abs(scrollY - set) > 3) return void (gliding = false); // something else scrolled
      at += (goal - at) * (1 - Math.exp(-Math.max(0, now - last) / 120));
      last = now;
      if (Math.abs(goal - at) < 0.6) at = goal;
      scrollTo({ top: at, behavior: "instant" });
      set = scrollY;
      if (at === goal) gliding = false;
      else requestAnimationFrame(step);
    });
  }

  addEventListener(
    "wheel",
    (e) => {
      if (calm.matches || e.ctrlKey || e.shiftKey || !e.deltaY || popups.some((p) => p.open)) return;
      e.preventDefault();
      const unit = [1, 32, innerHeight][e.deltaMode];
      glideTo((gliding ? goal : scrollY) + e.deltaY * unit);
    },
    { passive: false }
  );
  addEventListener("scroll", drift, { passive: true });
  addEventListener("resize", drift);

  // --------------------------------------------------------------------------
  // 8. Start
  // --------------------------------------------------------------------------
  history.scrollRestoration = "manual";
  addEventListener("popstate", () => {
    goingBack = false;
    route();
  });

  opening();
  loadPhotos().then((list) => {
    photos = list;
    if (list.length) usePhotos();
    else useEmptyFrames();
    narrow.addEventListener("change", () => (list.length || gallery.open ? buildWall() : useEmptyFrames()));
    route();
  });
})();
