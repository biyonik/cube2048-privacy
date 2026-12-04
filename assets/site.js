/* 2048 Cube: Twist & Merge · site script. No dependencies, no tracking. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LANG_KEY = "c2048-lang";

  function store(code) { try { localStorage.setItem(LANG_KEY, code); } catch (e) { /* private mode */ } }
  function stored() { try { return localStorage.getItem(LANG_KEY); } catch (e) { return null; } }

  /* ── Reveal on scroll ─────────────────────────────────────────────── */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("seen"); ro.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("seen"); });
  }

  /* ── Language menu: remember an explicit choice, close on outside tap ─ */
  document.querySelectorAll(".lang a[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () { store(a.getAttribute("data-lang")); });
  });
  document.addEventListener("click", function (ev) {
    document.querySelectorAll(".lang[open]").forEach(function (d) {
      if (!d.contains(ev.target)) d.removeAttribute("open");
    });
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") document.querySelectorAll(".lang[open]").forEach(function (d) { d.removeAttribute("open"); });
  });

  /* ── Language suggestion: offer, never redirect ───────────────────── */
  (function () {
    var data = document.getElementById("lang-data");
    if (!data || stored()) return;
    var info;
    try { info = JSON.parse(data.textContent); } catch (e) { return; }
    var here = info.current;
    var prefs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
    var want = null;
    for (var i = 0; i < prefs.length && !want; i++) {
      var p = String(prefs[i]).toLowerCase();
      var base = p.split("-")[0];
      if (base === "zh") want = "zh-tw";
      else if (info.langs[base]) want = base;
    }
    if (!want || want === here || !info.langs[want]) return;
    var t = info.langs[want];
    var box = document.createElement("div");
    box.className = "suggest slab";
    box.setAttribute("role", "region");
    box.setAttribute("lang", t.lang);
    box.setAttribute("dir", t.dir);
    box.setAttribute("aria-label", t.native);
    box.innerHTML =
      '<p></p><a class="key key--sm"><span></span></a>' +
      '<button class="x" type="button"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>';
    box.querySelector("p").textContent = t.suggest;
    var go = box.querySelector("a");
    go.href = t.href;
    go.setAttribute("hreflang", t.lang);
    go.querySelector("span").textContent = t.switch;
    go.addEventListener("click", function () { store(want); });
    var x = box.querySelector("button");
    x.setAttribute("aria-label", t.close);
    x.addEventListener("click", function () { store(here); box.remove(); });
    document.body.appendChild(box);
  })();

  /* ── Gallery: arrow keys and a lightbox ───────────────────────────── */
  var shots = document.querySelector(".shots");
  if (shots) {
    var rtl = getComputedStyle(shots).direction === "rtl";
    document.querySelectorAll("[data-scroll]").forEach(function (b) {
      b.addEventListener("click", function () {
        var step = shots.clientWidth * 0.8 * Number(b.getAttribute("data-scroll"));
        shots.scrollBy({ left: rtl ? -step : step, behavior: reduce ? "auto" : "smooth" });
      });
    });
    var box = document.getElementById("lightbox");
    if (box && typeof box.showModal === "function") {
      var big = box.querySelector("img");
      shots.querySelectorAll("button[data-full]").forEach(function (b) {
        b.addEventListener("click", function () {
          big.src = b.getAttribute("data-full");
          big.alt = b.querySelector("img").alt;
          box.showModal();
        });
      });
      box.addEventListener("click", function (ev) { if (ev.target === box) box.close(); });
    } else if (box) {
      shots.querySelectorAll("button[data-full]").forEach(function (b) {
        b.addEventListener("click", function () { window.open(b.getAttribute("data-full"), "_blank", "noopener"); });
      });
    }
  }

  /* ── Policy contents: mark the section being read ─────────────────── */
  var tocLinks = document.querySelectorAll(".toc a");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        tocLinks.forEach(function (a) { a.classList.remove("on"); });
        var a = byId[e.target.id];
        if (a) a.classList.add("on");
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* ── The cube ─────────────────────────────────────────────────────── *
   * 27 cubies, each a box of six dark faces with a sticker on every outer
   * side. A twist rotates one layer's cubies a quarter turn with a CSS
   * transition; when it lands, each cubie's resulting matrix is read back
   * and rounded, so it starts the next twist from where it is.           */
  var stage = document.querySelector(".stage");
  if (!stage || !("CSS" in window) || !CSS.supports("transform-style", "preserve-3d")) return;

  var cube = document.createElement("div");
  cube.className = "cube3d";
  var faces = { px: "R", nx: "L", py: "D", ny: "U", pz: "F", nz: "B" };
  var lightInk = { F: 1, B: 1, R: 1, L: 1 };
  var pool = [2, 2, 4, 4, 8, 8, 16, 16, 32, 32, 64, 128, 256, 512];
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var cubies = [];
  var C = 0;

  function sticker(face, value) {
    var s = document.createElement("b");
    s.className = "st f-" + face + (lightInk[face] ? " light-ink" : " dark-ink") + (String(value).length >= 4 ? " n4" : String(value).length === 3 ? " n3" : "") + (value >= 1024 ? " gold" : "");
    s.textContent = value;
    return s;
  }

  for (var x = -1; x <= 1; x++) for (var y = -1; y <= 1; y++) for (var z = -1; z <= 1; z++) {
    var el = document.createElement("div");
    el.className = "cubie";
    var sides = { px: x === 1, nx: x === -1, py: y === 1, ny: y === -1, pz: z === 1, nz: z === -1 };
    Object.keys(sides).forEach(function (k) {
      var f = document.createElement("i");
      f.className = k;
      if (sides[k]) {
        var v = pool[Math.floor(rnd() * pool.length)];
        if (k === "pz" && x === 0 && y === 0) v = 2048;
        if (k === "px" && y === -1 && z === 1) v = 1024;
        if (k === "ny" && x === 1 && z === 1) v = 1024;
        f.appendChild(sticker(faces[k], v));
      }
      el.appendChild(f);
    });
    cube.appendChild(el);
    cubies.push({ el: el, m: null, pos: [x, y, z] });
  }
  stage.appendChild(cube);
  stage.classList.add("live");
  stage.setAttribute("role", "img");

  function measure() { C = cube.getBoundingClientRect().width || cube.offsetWidth; }
  function place() {
    measure();
    cubies.forEach(function (c) {
      c.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, c.pos[0] * C, c.pos[1] * C, c.pos[2] * C, 1];
      c.el.style.transform = "matrix3d(" + c.m.join(",") + ")";
    });
  }
  // Cubie size depends on the viewport; rebuild positions from the logical
  // grid when it changes (between twists only).
  place();

  var yaw = -36, pitch = -24, spin = reduce ? 0 : 7; // degrees, degrees, deg/s
  function orient() { cube.style.transform = "rotateX(" + pitch + "deg) rotateY(" + yaw + "deg)"; }
  orient();

  // Drag to look around.
  var drag = null;
  stage.addEventListener("pointerdown", function (e) {
    drag = { x: e.clientX, y: e.clientY, yaw: yaw, pitch: pitch, id: e.pointerId, moved: false };
  });
  window.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 6) { drag.moved = true; try { stage.setPointerCapture(drag.id); } catch (er) { /* */ } }
    if (!drag.moved) return;
    yaw = drag.yaw + dx * 0.45;
    pitch = Math.max(-80, Math.min(80, drag.pitch - dy * 0.45));
    orient();
  });
  function end() { drag = null; }
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);

  var visible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(stage);
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) visible = false; });

  var last = 0;
  function frame(t) {
    if (last && visible && !drag && spin) { yaw += spin * Math.min(0.05, (t - last) / 1000); orient(); }
    last = t;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Twists.
  var axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  var turning = false, pendingResize = false;
  function round(m) {
    return m.map(function (v, i) {
      if (i >= 12 && i <= 14) return Math.round(v / C) * C;
      return Math.round(v);
    });
  }
  function readMatrix(el) {
    var s = getComputedStyle(el).transform;
    var nums = s.slice(s.indexOf("(") + 1, -1).split(",").map(Number);
    if (nums.length === 6) nums = [nums[0], nums[1], 0, 0, nums[2], nums[3], 0, 0, 0, 0, 1, 0, nums[4], nums[5], 0, 1];
    return nums;
  }
  function twist() {
    if (turning || !visible || document.hidden) return;
    if (pendingResize) { pendingResize = false; relayout(); }
    turning = true;
    var a = Math.floor(rnd() * 3);
    var layer = Math.floor(rnd() * 3) - 1;
    var dir = rnd() < 0.5 ? 1 : -1;
    var ax = axes[a];
    var moving = cubies.filter(function (c) { return Math.round(c.m[12 + a] / C) === layer; });
    moving.forEach(function (c) {
      c.el.style.transform = "rotate3d(" + ax.join(",") + ",0deg) matrix3d(" + c.m.join(",") + ")";
    });
    void cube.offsetWidth;
    moving.forEach(function (c) {
      c.el.classList.add("turning");
      c.el.style.transform = "rotate3d(" + ax.join(",") + "," + (90 * dir) + "deg) matrix3d(" + c.m.join(",") + ")";
    });
    setTimeout(function () {
      moving.forEach(function (c) {
        c.m = round(readMatrix(c.el));
        c.el.classList.remove("turning");
        c.el.style.transform = "matrix3d(" + c.m.join(",") + ")";
      });
      turning = false;
    }, 700);
  }
  // Rebuild after a resize: keep each cubie's orientation, rescale its place.
  function relayout() {
    var old = C;
    measure();
    if (!old || Math.abs(old - C) < 0.5) return;
    cubies.forEach(function (c) {
      for (var i = 12; i <= 14; i++) c.m[i] = Math.round(c.m[i] / old) * C;
      c.el.style.transform = "matrix3d(" + c.m.join(",") + ")";
    });
  }
  window.addEventListener("resize", function () { if (turning) pendingResize = true; else relayout(); });

  if (!reduce) {
    setTimeout(function loop() { twist(); setTimeout(loop, 1900 + rnd() * 900); }, 1200);
  }
})();
