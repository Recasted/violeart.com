// You don't need to edit this file.
// Artwork comes from the art/ folders, your text from site-info.txt.
(() => {
  const $ = (s) => document.querySelector(s);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(hover: none)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pad")) || 24;
  const EASE = "cubic-bezier(.2,.8,.2,1)";

  let artworks = [];
  let email = "hello@violeart.com";
  const gridImgs = [];
  const ringCards = []; // { el, img, index }

  const pad2 = (n) => String(n).padStart(2, "0");
  const altText = (a) =>
    `${a.title}, ${a.medium ? a.medium.toLowerCase() + " " : ""}${a.category} by Viole${a.year ? " (" + a.year + ")" : ""}`;

  /* ---------- text that fills the full width ---------- */
  function fitWidth(el) {
    let span = el.querySelector("span.fit");
    if (!span) {
      span = document.createElement("span");
      span.className = "fit";
      span.textContent = el.textContent;
      el.textContent = "";
      el.appendChild(span);
    }
    const cs = getComputedStyle(el);
    const avail = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    el.style.fontSize = "100px";
    el.style.fontSize = (100 * avail) / span.getBoundingClientRect().width + "px";
  }
  const fitAll = () => fitWidth($("#email"));

  /* ---------- your text ---------- */
  async function loadInfo() {
    try {
      const txt = await (await fetch("site-info.txt", { cache: "no-cache" })).text();
      const [head, ...rest] = txt.split(/^\s*About:\s*$/im);
      const get = (k) => ((head.match(new RegExp("^\\s*" + k + ":\\s*(.*)$", "im")) || [])[1] || "").trim();
      const e = get("Email");
      if (e) { email = e; const el = $("#email"); el.href = "mailto:" + e; el.textContent = e; }
      const ig = get("Instagram");
      if (ig) $("#instagram").href = ig; else $("#instagram").remove();
      const about = rest.join("").trim();
      if (about) {
        const body = $("#about-body");
        body.innerHTML = "";
        about.split(/\n\s*\n/).forEach((p) => {
          const el = document.createElement("p");
          el.textContent = p.trim();
          body.appendChild(el);
        });
      }
    } catch (e) { /* keep defaults */ }
  }

  /* ---------- 3D ring of works ---------- */
  function buildRing() {
    const ring = $("#ring"), wrap = $("#ring-wrap");
    if (!artworks.length) { wrap.remove(); $(".hero-line.right").remove(); return; }
    const mob = innerWidth < 760;
    const n = Math.max(10, Math.min(16, artworks.length));
    const items = Array.from({ length: n }, (_, i) => i % artworks.length);
    const hc = clamp(innerHeight * (mob ? 0.4 : 0.56), 200, 640);
    const widths = items.map((i) => clamp(hc * (artworks[i].w / artworks[i].h), hc * 0.62, hc * 1.55));
    const total = widths.reduce((s, w) => s + w, 0);
    const minR = innerWidth * (mob ? 0.55 : 0.42);
    const gap = Math.max(hc * 0.2, (2 * Math.PI * minR - total) / n);
    const r = (total + gap * n) / (2 * Math.PI);
    let arc = 0;
    items.forEach((idx, k) => {
      const a = artworks[idx], w = widths[k];
      const theta = ((arc + w / 2) / r) * (180 / Math.PI);
      arc += w + gap;
      const el = document.createElement("div");
      el.className = "card";
      el.style.width = w + "px";
      el.style.height = hc + "px";
      el.style.marginLeft = -w / 2 + "px";
      el.style.marginTop = -hc / 2 + "px";
      el.style.transform = `rotateY(${theta}deg) translateZ(${r}px)`;
      const img = document.createElement("img");
      img.src = a.image;
      img.alt = "";
      img.draggable = false;
      el.appendChild(img);
      ring.appendChild(el);
      ringCards.push({ el, img, index: idx });
    });

    // ring and name as one block, centred in the screen, never overlapping
    const name = $(".name");
    const placeHero = () => {
      const gap = Math.max(18, innerHeight * 0.03);
      const block = hc * 1.08 + gap + name.offsetHeight;
      const top = Math.max(70, (innerHeight - block) / 2 + 10);
      const cy = top + (hc * 1.08) / 2;
      ring.style.top = cy + "px";
      wrap.style.perspectiveOrigin = "50% " + cy + "px";
      name.style.top = top + hc * 1.08 + gap + "px";
    };
    placeHero();
    addEventListener("resize", placeHero);

    let rot = 0, vel = 0, tilt = -5, mx = 0, my = 0;
    const base = reduce ? 0 : -0.045;
    let drag = null, lastScroll = scrollY;
    wrap.addEventListener("pointerdown", (e) => {
      drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: 0, target: e.target };
      wrap.classList.add("dragging");
      wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.last;
      drag.last = e.clientX;
      drag.moved += Math.abs(dx);
      rot += dx * 0.12;
      vel = dx * 0.12;
    });
    const end = (e) => {
      if (!drag) return;
      wrap.classList.remove("dragging");
      if (drag.moved < 6) { // a click, not a drag: open the work under the pointer
        const el = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.classList && x.classList.contains("card"));
        const c = el && ringCards.find((c) => c.el === el);
        if (c) openViewer(c.index, c.img);
      }
      drag = null;
    };
    wrap.addEventListener("pointerup", end);
    wrap.addEventListener("pointercancel", end);
    addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
    addEventListener("scroll", () => {
      const d = scrollY - lastScroll;
      lastScroll = scrollY;
      if (!reduce) vel = clamp(vel - d * 0.012, -4, 4);
    }, { passive: true });

    (function tick() {
      if (scrollY < innerHeight * 1.1 && !document.body.classList.contains("viewing")) {
        if (!drag) { vel += (base - vel) * 0.025; rot += vel; }
        tilt += (-5 + my * 6 - tilt) * 0.05;
        ring.style.transform = `translateY(${r * Math.sin((tilt * Math.PI) / 180)}px) translateZ(${-r}px) rotateX(${tilt}deg) rotateY(${rot + mx * 6}deg)`;
      }
      requestAnimationFrame(tick);
    })();
  }

  /* ---------- grid and list ---------- */
  const PLACES = [
    { c: "1 / 7", m: "0" }, { c: "8 / 13", m: "24vh" },
    { c: "3 / 10", m: "0" },
    { c: "1 / 6", m: "0" }, { c: "7 / 13", m: "14vh" },
    { c: "2 / 8", m: "0" }, { c: "9 / 13", m: "30vh" },
  ];

  let io;
  const observe = (el) => {
    if (reduce) return el.classList.add("in");
    io = io || new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    io.observe(el);
  };

  function buildWork() {
    $("#count").textContent = "(" + artworks.length + ")";
    const years = artworks.map((a) => parseInt(a.year)).filter(Boolean);
    if (years.length) {
      const lo = Math.min(...years), hi = Math.max(...years);
      $("#years").textContent = lo === hi ? String(lo) : lo + " — " + hi;
    }
    const grid = $("#grid"), list = $("#list");
    artworks.forEach((a, i) => {
      const fig = document.createElement("figure");
      fig.className = "item";
      const p = PLACES[i % PLACES.length];
      fig.style.gridColumn = p.c;
      fig.style.marginTop = p.m;
      fig.innerHTML = '<div class="media"><img loading="lazy"></div><figcaption class="cap"><span class="n"></span><span class="t"></span><span class="y"></span></figcaption>';
      const img = fig.querySelector("img");
      img.width = a.w; img.height = a.h;
      img.src = a.image;
      img.alt = altText(a);
      fig.querySelector(".n").textContent = pad2(i + 1);
      fig.querySelector(".t").textContent = a.title;
      fig.querySelector(".y").textContent = a.year || "";
      fig.addEventListener("click", () => openViewer(i, img));
      gridImgs[i] = img;
      grid.appendChild(fig);
      observe(fig);

      const li = document.createElement("li");
      li.innerHTML = '<span class="n"></span><span class="t"></span><span class="m"></span><span class="s"></span><span class="y"></span>';
      li.querySelector(".n").textContent = pad2(i + 1);
      li.querySelector(".t").textContent = a.title;
      li.querySelector(".m").textContent = a.medium || "";
      li.querySelector(".s").textContent = a.size || "";
      li.querySelector(".y").textContent = a.year || "";
      li.addEventListener("click", () => openViewer(i, null));
      li.addEventListener("mouseenter", () => showPreview(a));
      li.addEventListener("mouseleave", hidePreview);
      list.appendChild(li);
    });

    document.querySelectorAll(".toggle button").forEach((b) => b.addEventListener("click", () => {
      document.querySelectorAll(".toggle button").forEach((x) => x.classList.toggle("on", x === b));
      const listView = b.dataset.view === "list";
      grid.hidden = listView;
      list.hidden = !listView;
    }));
  }

  // picture following the mouse in list view
  const prev = $("#preview"), prevImg = prev.querySelector("img");
  let px = 0, py = 0, tx = 0, ty = 0, pvOn = false;
  function showPreview(a) {
    if (touch) return;
    prevImg.src = a.image;
    prev.classList.add("show");
    if (!pvOn) { pvOn = true; px = tx; py = ty; requestAnimationFrame(movePreview); }
  }
  function hidePreview() { prev.classList.remove("show"); pvOn = false; }
  addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; });
  function movePreview() {
    const dx = tx - px;
    px += dx * 0.14; py += (ty - py) * 0.14;
    prev.style.transform = `translate(${px + 28}px, ${py - prev.offsetHeight / 2}px) rotate(${clamp(dx * 0.05, -8, 8)}deg)`;
    if (pvOn) requestAnimationFrame(movePreview);
  }

  /* ---------- enlarged view with 3D zoom ---------- */
  const viewer = $("#viewer"), vImg = $("#v-img");
  let cur = 0, base = { x: 0, y: 0, w: 1, h: 1 };
  let zT = 1, oxT = 0, oyT = 0, zC = 1, oxC = 0, oyC = 0, running = false;

  function fitBox(a) {
    const p = pad(), mob = innerWidth < 760;
    const box = mob
      ? { x: p, y: p * 3, w: innerWidth - p * 2, h: innerHeight * 0.58 }
      : { x: p * 2 + Math.min(300, innerWidth * 0.22), y: p * 3, w: innerWidth - (p * 3 + Math.min(300, innerWidth * 0.22)), h: innerHeight - p * 4 };
    const s = Math.min(box.w / a.w, box.h / a.h), w = a.w * s, h = a.h * s;
    return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
  }
  const tf = (x, y, s) => `translate(${x}px,${y}px) scale(${s})`;
  const tf3d = (x, y, s, ry, rx) =>
    `translate(${x}px,${y}px) scale(${s}) translate(${base.w / 2}px,${base.h / 2}px) rotateY(${ry}deg) rotateX(${rx}deg) translate(${-base.w / 2}px,${-base.h / 2}px)`;

  function layout() {
    base = fitBox(artworks[cur]);
    vImg.style.width = base.w + "px";
    vImg.style.height = base.h + "px";
    zT = zC = 1; oxT = oxC = oyT = oyC = 0;
    viewer.classList.remove("zoomed");
    vImg.style.transform = tf(base.x, base.y, 1);
  }

  function setInfo() {
    const a = artworks[cur];
    vImg.src = a.image;
    vImg.alt = altText(a);
    $("#v-count").textContent = pad2(cur + 1) + " / " + pad2(artworks.length);
    $("#v-title").textContent = a.title;
    const dl = $("#v-meta");
    dl.innerHTML = "";
    [["Medium", a.medium], ["Size", a.size], ["Year", a.year]].forEach(([k, v]) => {
      if (!v) return;
      const dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.textContent = k; dd.textContent = v;
      dl.append(dt, dd);
    });
    $("#v-enquire").href = "mailto:" + email + "?subject=" + encodeURIComponent("Enquiry: " + a.title);
  }

  function loop() {
    zC += (zT - zC) * 0.14; oxC += (oxT - oxC) * 0.14; oyC += (oyT - oyC) * 0.14;
    vImg.style.transform = tf(base.x + oxC, base.y + oyC, zC);
    if (viewer.classList.contains("open")) requestAnimationFrame(loop); else running = false;
  }

  const visibleRect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth ? r : null;
  };
  let source = null;

  function openViewer(i, fromImg) {
    cur = i;
    source = fromImg;
    setInfo();
    layout();
    viewer.classList.add("open");
    viewer.setAttribute("aria-hidden", "false");
    document.body.classList.add("viewing");
    hidePreview();
    const r = visibleRect(fromImg);
    if (!reduce) {
      if (r) {
        const s = r.width / base.w;
        vImg.animate([
          { transform: tf3d(r.left, r.top, s, 0, 0) },
          { transform: tf3d((r.left + base.x) / 2, (r.top + base.y) / 2, (s + 1) / 2, -14, 5), offset: 0.45 },
          { transform: tf3d(base.x, base.y, 1, 0, 0) },
        ], { duration: 1000, easing: EASE });
      } else {
        vImg.animate([{ opacity: 0, transform: tf3d(base.x, base.y + 40, 0.94, -10, 4) }, { opacity: 1, transform: tf3d(base.x, base.y, 1, 0, 0) }],
          { duration: 800, easing: EASE });
      }
    }
    if (!running) { running = true; requestAnimationFrame(loop); }
  }

  function closeViewer() {
    const from = tf(base.x + oxC, base.y + oyC, zC);
    const fromHere = source && (source === gridImgs[cur] || ringCards.some((c) => c.img === source && c.index === cur));
    const r = (fromHere && visibleRect(source)) || visibleRect(gridImgs[cur]);
    viewer.classList.remove("open", "zoomed");
    viewer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("viewing");
    if (reduce) return;
    const anim = r
      ? vImg.animate([
          { transform: from },
          { transform: tf3d(r.left, r.top, r.width / base.w, 10, -3), offset: 0.6 },
          { transform: tf3d(r.left, r.top, r.width / base.w, 0, 0), opacity: 0.4 },
        ], { duration: 750, easing: EASE, fill: "forwards" })
      : vImg.animate([{ opacity: 1 }, { opacity: 0, transform: tf(base.x, base.y + 30, 0.96) }], { duration: 450, easing: EASE, fill: "forwards" });
    anim.onfinish = () => anim.cancel();
  }

  function step(dir) {
    const go = () => {
      cur = (cur + dir + artworks.length) % artworks.length;
      source = gridImgs[cur];
      setInfo();
      layout();
      if (!reduce) vImg.animate([
        { transform: tf3d(base.x + dir * 90, base.y, 0.94, dir * 28, 0), opacity: 0 },
        { transform: tf3d(base.x, base.y, 1, 0, 0), opacity: 1 },
      ], { duration: 700, easing: EASE });
    };
    if (reduce) return go();
    const a = vImg.animate([
      { transform: tf3d(base.x + oxC, base.y + oyC, zC, 0, 0), opacity: 1 },
      { transform: tf3d(base.x - dir * 90, base.y, 0.94, -dir * 28, 0), opacity: 0 },
    ], { duration: 300, easing: "ease-in", fill: "forwards" });
    a.onfinish = () => { a.cancel(); go(); };
  }

  // zoom: the picture follows the mouse so every corner can be reached
  function panTo(x, y) {
    if (zT <= 1) { oxT = oyT = 0; return; }
    const W = base.w * zT, H = base.h * zT;
    const left = W > innerWidth ? -(x / innerWidth) * (W - innerWidth) : (innerWidth - W) / 2;
    const top = H > innerHeight ? -(y / innerHeight) * (H - innerHeight) : (innerHeight - H) / 2;
    oxT = left - base.x; oyT = top - base.y;
  }
  function zoomAt(x, y, z) {
    const u = (x - (base.x + oxT)) / zT, v = (y - (base.y + oyT)) / zT;
    zT = z;
    oxT = z === 1 ? 0 : x - u * z - base.x;
    oyT = z === 1 ? 0 : y - v * z - base.y;
    viewer.classList.toggle("zoomed", z > 1);
  }

  let down = null, moved = false;
  vImg.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, type: e.pointerType }; moved = false; });
  addEventListener("pointermove", (e) => {
    if (!viewer.classList.contains("open")) return;
    if (e.pointerType === "mouse") panTo(e.clientX, e.clientY);
    else if (down && zT > 1) {
      oxT += e.clientX - down.x; oyT += e.clientY - down.y; oxC = oxT; oyC = oyT;
      down.x = e.clientX; down.y = e.clientY; moved = true;
    } else if (down && Math.abs(e.clientX - down.x) > 10) moved = true;
  });
  addEventListener("pointerup", (e) => {
    if (!down || !viewer.classList.contains("open")) { down = null; return; }
    const dx = e.clientX - down.x;
    if (down.type !== "mouse" && zT === 1 && Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
    else if (!moved) {
      if (down.type === "mouse") { zT = zT > 1 ? 1 : 2.4; viewer.classList.toggle("zoomed", zT > 1); panTo(e.clientX, e.clientY); }
      else zoomAt(e.clientX, e.clientY, zT > 1 ? 1 : 2.4);
    }
    down = null;
  });
  viewer.addEventListener("wheel", (e) => {
    e.preventDefault();
    let z = clamp(zT * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 1, 4.5);
    if (z < 1.03) z = 1;
    zT = z;
    viewer.classList.toggle("zoomed", z > 1);
    panTo(e.clientX, e.clientY);
  }, { passive: false });
  $(".v-stage").addEventListener("click", (e) => { if (e.target === e.currentTarget) closeViewer(); });
  $("#v-close").addEventListener("click", closeViewer);
  $("#v-prev").addEventListener("click", () => step(-1));
  $("#v-next").addEventListener("click", () => step(1));
  addEventListener("keydown", (e) => {
    if (!viewer.classList.contains("open")) return;
    if (e.key === "Escape") { if (zT > 1) { zT = 1; viewer.classList.remove("zoomed"); panTo(0, 0); } else closeViewer(); }
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  /* ---------- start ---------- */
  async function init() {
    $("#year").textContent = new Date().getFullYear();
    await loadInfo();
    try { artworks = await (await fetch("artworks.json", { cache: "no-cache" })).json(); } catch (e) { artworks = []; }
    await Promise.all(artworks.map((a) => new Promise((res) => {
      const im = new Image();
      im.onload = () => { a.w = im.naturalWidth; a.h = im.naturalHeight; res(); };
      im.onerror = () => { a.w = 4; a.h = 5; res(); };
      im.src = a.image;
    })));
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]);
    fitAll();
    buildRing();
    buildWork();
    let rt;
    addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => { fitAll(); if (viewer.classList.contains("open")) layout(); }, 120);
    });
  }
  init();
})();
