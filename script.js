(() => {
  const config = window.PORTFOLIO_CONFIG;
  if (!config) return;

  const isDesktop = () => window.innerWidth >= 992;
  const lerp = (a, b, t) => a + (b - a) * t;

  const body = document.body;
  const smoothWrapper = document.getElementById("smooth-wrapper");
  const navBookLink = document.getElementById("nav-book-link");
  const heroTagline = document.getElementById("hero-tagline");
  const heroGallery = document.getElementById("hero-gallery");
  const footerCopyright = document.getElementById("footer-copyright");
  const cursorPill = document.getElementById("cursor-pill");
  const cursorLabel = cursorPill.querySelector(".cursor-pill__label");

  const lightbox = document.getElementById("lightbox");
  const lightboxStage = document.getElementById("lightbox-stage");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxFrame = document.getElementById("lightbox-frame");
  const lightboxViewport = lightboxFrame.parentElement;
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  const lightboxRail = document.getElementById("lightbox-rail");

  const flatTiles = [];
  let currentIdx = 0;

  let scrollTarget = 0;
  let scrollCurrent = 0;

  let mouseX = -100;
  let mouseY = -100;
  let cursorX = -100;
  let cursorY = -100;

  // --------------------------------------------------------------------------
  // 1. Hydrate Minimal Copy & Direct Appointment Link
  // --------------------------------------------------------------------------
  document.title = config.pageTitle;
  heroTagline.textContent = config.name;
  footerCopyright.textContent = config.copyright;
  if (navBookLink && config.booking && config.booking.appointmentUrl) {
    navBookLink.href = config.booking.appointmentUrl;
  }

  // --------------------------------------------------------------------------
  // 2. Viewport Entrance Observer
  // --------------------------------------------------------------------------
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-inview");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px 80px 0px" }
  );

  // --------------------------------------------------------------------------
  // 3. Build Staggered Gallery (photos.json, or placeholder squares when empty)
  // --------------------------------------------------------------------------
  const PHOTO_PATH = /^assets\/photos\/[\w-]+\.jpg$/;
  // Desktop fills from the middle out, because the outer columns run off-screen.
  const DESKTOP_FILL = [2, 1, 3, 0, 4];
  const MOBILE_FILL = [0, 1];
  let photos = [];
  let builtFor = "";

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

  function photoColumns() {
    const fill = isDesktop() ? DESKTOP_FILL : MOBILE_FILL;
    const columns = fill.map(() => []);
    photos.forEach((photo, i) => columns[fill[i % fill.length]].push(photo));
    // Keep the first row whole until there are enough photos to fill it.
    columns.forEach((col, i) => {
      if (!col.length) col.push({ ...config.galleryColumns[i][0], isFiller: true });
    });
    return columns;
  }

  function buildTile(tile, colIdx, tileIdx) {
    const wrap = document.createElement("div");
    wrap.className = "c-home__gallery-media-wrap";
    wrap.style.setProperty("--reveal-delay", `${Math.min((colIdx + tileIdx) * 65, 340)}ms`);

    const inner = document.createElement("div");
    inner.className = "c-home__gallery-media-inner";
    inner.style.backgroundColor = tile.color || "#d4d4d4";

    if (tile.src) {
      wrap.style.aspectRatio = `${tile.w} / ${tile.h}`;
      const img = document.createElement("img");
      img.src = tile.src;
      img.alt = tile.alt;
      img.loading = tileIdx === 0 ? "eager" : "lazy";
      inner.appendChild(img);
    }

    wrap.appendChild(inner);
    if (tile.isFiller) {
      wrap.style.cursor = "default";
    } else {
      wrap.addEventListener("click", () => openLightbox(flatTiles.indexOf(tile)));
      wrap.addEventListener("mouseenter", () => {
        cursorLabel.textContent = "VIEW";
        cursorPill.classList.add("is-visible");
      });
      wrap.addEventListener("mouseleave", () => cursorPill.classList.remove("is-visible"));
    }
    revealObserver.observe(wrap);
    return wrap;
  }

  function buildGallery() {
    const layout = photos.length ? (isDesktop() ? "desktop" : "mobile") : "placeholder";
    if (layout === builtFor) return;
    builtFor = layout;

    const columns = photos.length ? photoColumns() : config.galleryColumns;
    flatTiles.splice(0, flatTiles.length, ...(photos.length ? photos : columns.flat()));
    revealObserver.disconnect();
    heroGallery.replaceChildren(
      ...columns.map((colTiles, colIdx) => {
        const colEl = document.createElement("div");
        colEl.className = "c-home__gallery-col";
        colEl.dataset.col = String(colIdx + 1);
        colEl.append(...colTiles.map((tile, tileIdx) => buildTile(tile, colIdx, tileIdx)));
        return colEl;
      })
    );
    syncScrollHeight();
  }

  // --------------------------------------------------------------------------
  // 4. Silky Inertia Smooth Scroll + Parallax + Cursor Loop
  // --------------------------------------------------------------------------
  function syncScrollHeight() {
    if (isDesktop()) {
      body.style.height = `${smoothWrapper.offsetHeight}px`;
    } else {
      body.style.height = "";
      smoothWrapper.style.transform = "";
    }
  }

  function animateLoop() {
    if (isDesktop()) {
      scrollTarget = window.scrollY;
      scrollCurrent = lerp(scrollCurrent, scrollTarget, 0.075);
      if (Math.abs(scrollTarget - scrollCurrent) < 0.05) scrollCurrent = scrollTarget;
      smoothWrapper.style.transform = `translate3d(0, ${-scrollCurrent.toFixed(2)}px, 0)`;

      const cols = heroGallery.querySelectorAll(".c-home__gallery-col");
      const speeds = [0.045, -0.055, 0.085, -0.035, 0.055];
      cols.forEach((col, i) => {
        col.style.transform = `translate3d(0, ${(scrollCurrent * (speeds[i] || 0)).toFixed(2)}px, 0)`;
      });

      cursorX = lerp(cursorX, mouseX, 0.18);
      cursorY = lerp(cursorY, mouseY, 0.18);
      const scale = cursorPill.classList.contains("is-visible") ? 1 : 0.75;
      cursorPill.style.transform = `translate3d(${(cursorX + 14).toFixed(1)}px, ${(cursorY - 14).toFixed(1)}px, 0) scale(${scale})`;
    }

    requestAnimationFrame(animateLoop);
  }

  window.addEventListener(
    "mousemove",
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    },
    { passive: true }
  );

  // --------------------------------------------------------------------------
  // 5. Magnetic Micro-Interaction
  // --------------------------------------------------------------------------
  document.querySelectorAll(".js-magnetic").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      if (!isDesktop()) return;
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    el.addEventListener("mouseleave", () => {
      el.style.transform = "";
    });
  });

  // --------------------------------------------------------------------------
  // 6. Full-Viewport Editorial Lightbox + Tactile Bottom Scrubber + Swipe
  // --------------------------------------------------------------------------
  let isAnimatingFrame = false;
  let touchStartX = 0;

  function buildLightboxRail() {
    lightboxRail.innerHTML = "";
    flatTiles.forEach((tile, idx) => {
      const bar = document.createElement("button");
      bar.type = "button";
      bar.className = "lightbox__thumb";
      bar.setAttribute("aria-label", `Frame ${idx + 1}`);
      bar.addEventListener("click", () => {
        if (idx === currentIdx) return;
        goToLightboxIndex(idx, idx > currentIdx ? 1 : -1);
      });
      lightboxRail.appendChild(bar);
    });
  }

  function paintLightboxFrame() {
    const tile = flatTiles[currentIdx];
    if (!tile) return;
    lightboxCounter.textContent = `${String(currentIdx + 1).padStart(2, "0")} / ${String(flatTiles.length).padStart(2, "0")}`;
    lightboxFrame.innerHTML = "";
    lightboxViewport.classList.toggle("is--photo", Boolean(tile.src));

    if (tile.src) {
      lightboxFrame.style.backgroundColor = "transparent";
      const img = document.createElement("img");
      img.src = tile.src;
      img.alt = tile.alt;
      lightboxFrame.appendChild(img);
    } else {
      lightboxFrame.style.backgroundColor = tile.color || "#d4d4d4";
    }

    const bars = Array.from(lightboxRail.querySelectorAll(".lightbox__thumb"));
    bars.forEach((el, i) => el.classList.toggle("is--active", i === currentIdx));
  }

  function goToLightboxIndex(targetIdx, direction = 1) {
    if (isAnimatingFrame) return;
    isAnimatingFrame = true;

    const exitClass = direction >= 0 ? "is-exit-left" : "is-exit-right";
    const enterClass = direction >= 0 ? "is-enter-left" : "is-enter-right";

    lightboxFrame.classList.add(exitClass);
    setTimeout(() => {
      currentIdx = (targetIdx + flatTiles.length) % flatTiles.length;
      paintLightboxFrame();
      lightboxFrame.classList.remove(exitClass);
      lightboxFrame.classList.add(enterClass);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          lightboxFrame.classList.remove(enterClass);
          setTimeout(() => {
            isAnimatingFrame = false;
          }, 260);
        });
      });
    }, 170);
  }

  function openLightbox(idx) {
    cursorPill.classList.remove("is-visible");
    if (!lightboxRail.children.length) buildLightboxRail();
    currentIdx = idx;
    paintLightboxFrame();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    body.classList.add("modal--open");
  }

  function closeLightbox() {
    cursorPill.classList.remove("is-visible");
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    body.classList.remove("modal--open");
  }

  function stepLightbox(delta) {
    goToLightboxIndex(currentIdx + delta, delta);
  }

  lightboxPrev.addEventListener("mouseenter", () => {
    cursorLabel.textContent = "PREV";
    cursorPill.classList.add("is-visible");
  });
  lightboxPrev.addEventListener("mouseleave", () => cursorPill.classList.remove("is-visible"));

  lightboxNext.addEventListener("mouseenter", () => {
    cursorLabel.textContent = "NEXT";
    cursorPill.classList.add("is-visible");
  });
  lightboxNext.addEventListener("mouseleave", () => cursorPill.classList.remove("is-visible"));

  lightboxStage.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
    },
    { passive: true }
  );
  lightboxStage.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) stepLightbox(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );

  // --------------------------------------------------------------------------
  // 7. Events & Boot
  // --------------------------------------------------------------------------
  lightboxClose.addEventListener("click", closeLightbox);
  lightboxPrev.addEventListener("click", () => stepLightbox(-1));
  lightboxNext.addEventListener("click", () => stepLightbox(1));

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("is-open")) {
      closeLightbox();
    } else if (lightbox.classList.contains("is-open")) {
      if (e.key === "ArrowRight") stepLightbox(1);
      else if (e.key === "ArrowLeft") stepLightbox(-1);
    }
  });

  window.addEventListener("resize", () => {
    buildGallery();
    syncScrollHeight();
  });

  // Boot
  loadPhotos().then((list) => {
    photos = list;
    buildGallery();
  });
  syncScrollHeight();
  requestAnimationFrame(() => {
    body.classList.add("is-loaded");
    animateLoop();
  });
})();
