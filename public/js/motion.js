/* Motion and gallery: hero slideshow, scroll reveals, auto-scrolling estate gallery with lightbox.
   Everything respects the "reduce motion" setting and the page still works without this file. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  if (!reduce) root.classList.add("js-motion");

  /* ---- header turns compact once the page scrolls ---- */
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      if ((window.scrollY || 0) > 24) root.setAttribute("data-scrolled", ""); else root.removeAttribute("data-scrolled");
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---- hero slideshow ---- */
  var hero = document.querySelector("[data-slider]");
  if (hero) {
    var slides = [].slice.call(hero.querySelectorAll(".slide"));
    var dots = hero.querySelector(".slide-dots");
    var label = hero.querySelector(".slide-label");
    var btn = hero.querySelector(".slide-pause");
    var cur = 0, timer = null, playing = !reduce, DUR = 6500;
    slides.forEach(function (s, i) {
      var d = document.createElement("button"); d.type = "button"; d.className = "dot";
      d.setAttribute("aria-label", "Show photo " + (i + 1) + ": " + (s.getAttribute("data-label") || ""));
      d.addEventListener("click", function () { go(i); restart(); });
      dots.appendChild(d);
    });
    var dotEls = [].slice.call(dots.children);
    function show(i) {
      slides.forEach(function (s, k) { s.classList.toggle("on", k === i); });
      dotEls.forEach(function (d, k) { d.classList.toggle("on", k === i); d.style.setProperty("--dur", DUR + "ms"); d.setAttribute("aria-current", k === i ? "true" : "false"); });
      if (label) label.textContent = slides[i].getAttribute("data-label") || "";
      cur = i;
    }
    function go(i) { show((i + slides.length) % slides.length); }
    function tick() { go(cur + 1); }
    function start() { if (!playing || timer) return; timer = setInterval(tick, DUR); hero.classList.add("playing"); }
    function stop() { clearInterval(timer); timer = null; hero.classList.remove("playing"); }
    function restart() { stop(); start(); }
    if (btn) btn.addEventListener("click", function () {
      playing = !playing; btn.setAttribute("aria-pressed", String(!playing));
      btn.textContent = playing ? "Pause" : "Play";
      if (playing) start(); else stop();
    });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    show(0); start();
  }

  /* ---- reveal on scroll (small and quick). Also picks up elements the page adds later. ---- */
  var io = null;
  if (!reduce && "IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  }
  function watch() {
    [].slice.call(document.querySelectorAll("[data-reveal]:not([data-rv])")).forEach(function (el) {
      el.setAttribute("data-rv", "");
      if (!io) { el.classList.add("in"); return; }
      var sibs = el.parentNode ? [].slice.call(el.parentNode.children).filter(function (c) { return c.hasAttribute("data-reveal"); }) : [el];
      el.style.setProperty("--d", Math.min(sibs.indexOf(el), 4) * 90 + "ms");
      io.observe(el);
    });
  }
  watch();
  if (io && "MutationObserver" in window) new MutationObserver(watch).observe(document.body, { childList: true, subtree: true });

  /* ---- estate gallery: slow auto-scroll, pause on hover, click for large photo ---- */
  var gal = document.querySelector("[data-gallery]");
  if (gal) {
    var track = gal.querySelector(".gal-track");
    var items = [].slice.call(track.querySelectorAll("a"));
    if (!reduce) items.forEach(function (a) { var c = a.cloneNode(true); c.setAttribute("aria-hidden", "true"); c.tabIndex = -1; track.appendChild(c); });
    else gal.classList.add("static");
    var box = null, idx = 0, lastFocus = null;
    function open(i) {
      idx = (i + items.length) % items.length; lastFocus = document.activeElement;
      if (!box) {
        box = document.createElement("div"); box.className = "lightbox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Estate photos");
        box.innerHTML = '<button class="lb-close" aria-label="Close">Close</button><button class="lb-prev" aria-label="Previous photo">&#8249;</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-next" aria-label="Next photo">&#8250;</button>';
        document.body.appendChild(box);
        box.addEventListener("click", function (e) { if (e.target === box) close(); });
        box.querySelector(".lb-close").addEventListener("click", close);
        box.querySelector(".lb-prev").addEventListener("click", function () { open(idx - 1); });
        box.querySelector(".lb-next").addEventListener("click", function () { open(idx + 1); });
        var sx = null;
        box.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
        box.addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) open(idx + (dx < 0 ? 1 : -1)); sx = null; });
      }
      var a = items[idx];
      box.querySelector("img").src = a.getAttribute("href"); box.querySelector("img").alt = a.getAttribute("data-alt") || "";
      box.querySelector("figcaption").textContent = a.getAttribute("data-alt") || "";
      box.classList.add("open"); document.body.style.overflow = "hidden"; box.querySelector(".lb-close").focus();
    }
    function close() { if (!box) return; box.classList.remove("open"); document.body.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    track.addEventListener("click", function (e) {
      var a = e.target.closest("a"); if (!a) return; e.preventDefault();
      var n = items.indexOf(a); if (n < 0) n = items.indexOf(items.filter(function (x) { return x.getAttribute("href") === a.getAttribute("href"); })[0]);
      open(n);
    });
    document.addEventListener("keydown", function (e) {
      if (!box || !box.classList.contains("open")) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowRight") open(idx + 1); else if (e.key === "ArrowLeft") open(idx - 1);
    });
  }
})();

/* ---- hero video: plays only when allowed, fades in over the poster ---- */
(function () {
  "use strict";
  var v = document.getElementById("heroVid");
  if (!v) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var conn = navigator.connection || {};
  if (reduce || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "")) return;   // stay on the still photo
  v.addEventListener("playing", function () { v.classList.add("on"); });
  var p = v.play(); if (p && p.catch) p.catch(function () { /* autoplay refused: the photo stays */ });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } else v.pause(); }); }, { threshold: 0.05 }).observe(v);
  }
})();

/* ---- floating coffee beans, cherries, leaves and peppercorns ---- */
(function () {
  "use strict";
  var cvs = [].slice.call(document.querySelectorAll("canvas.seeds"));
  if (!cvs.length) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { cvs.forEach(function (c) { c.style.display = "none"; }); return; }
  var small = window.innerWidth < 720, TAU = Math.PI * 2;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(w) { var t = Math.random() * w.reduce(function (a, b) { return a + b[1]; }, 0); for (var i = 0; i < w.length; i++) { t -= w[i][1]; if (t <= 0) return w[i][0]; } return w[0][0]; }

  function drawBean(c, s) {
    var g = c.createLinearGradient(-s, -s, s, s); g.addColorStop(0, "#8A5530"); g.addColorStop(1, "#3B2113");
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, s, s * 0.68, 0, 0, TAU); c.fill();
    c.strokeStyle = "rgba(255,225,190,.55)"; c.lineWidth = Math.max(1, s * 0.11); c.lineCap = "round";
    c.beginPath(); c.moveTo(-s * 0.85, 0); c.bezierCurveTo(-s * 0.3, -s * 0.3, s * 0.3, s * 0.3, s * 0.85, 0); c.stroke();
  }
  function drawCherry(c, s) {
    c.fillStyle = "#C23B2E"; c.beginPath(); c.arc(0, 0, s * 0.8, 0, TAU); c.fill();
    c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.arc(-s * 0.28, -s * 0.28, s * 0.22, 0, TAU); c.fill();
    c.strokeStyle = "#2F6B45"; c.lineWidth = Math.max(1, s * 0.14); c.beginPath(); c.moveTo(0, -s * 0.78); c.lineTo(s * 0.15, -s * 1.15); c.stroke();
  }
  function drawLeaf(c, s, hue) {
    c.fillStyle = hue; c.beginPath(); c.moveTo(-s * 1.5, 0); c.quadraticCurveTo(0, -s * 1.1, s * 1.5, 0); c.quadraticCurveTo(0, s * 1.1, -s * 1.5, 0); c.fill();
    c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = Math.max(1, s * 0.09); c.beginPath(); c.moveTo(-s * 1.4, 0); c.lineTo(s * 1.3, 0); c.stroke();
  }
  function drawPepper(c, s, green) {
    c.fillStyle = green ? "#8DB36A" : "#2B2822"; c.beginPath(); c.arc(0, 0, s * 0.5, 0, TAU); c.fill();
    c.fillStyle = "rgba(255,255,255,.25)"; c.beginPath(); c.arc(-s * 0.16, -s * 0.16, s * 0.14, 0, TAU); c.fill();
  }
  var KINDS = { bean: drawBean, cherry: drawCherry, leaf: function (c, s) { drawLeaf(c, s, "#3E7D52"); }, leaf2: function (c, s) { drawLeaf(c, s, "#7FB283"); }, pepper: function (c, s) { drawPepper(c, s, false); }, gpepper: function (c, s) { drawPepper(c, s, true); } };
  var MIX = [["bean", 3], ["leaf", 3], ["leaf2", 2], ["cherry", 1.5], ["pepper", 2], ["gpepper", 1]];

  cvs.forEach(function (cv) {
    var c = cv.getContext("2d"); if (!c) return;
    var soft = cv.getAttribute("data-seeds") === "soft";
    var N = (soft ? 11 : 26) * (small ? 0.5 : 1), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), items = [], run = false, last = 0;
    function size() { var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    function make(initial) {
      var depth = rnd(0.35, 1); // far = small, slow, faint
      return { k: pick(MIX), x: rnd(0, W), y: initial ? rnd(-20, H) : rnd(-60, -10), s: (soft ? 5 : 6) + depth * (soft ? 8 : 13), d: depth,
        vy: 12 + depth * 26, ph: rnd(0, TAU), sw: rnd(10, 34), sp: rnd(0.4, 1.1), r: rnd(0, TAU), vr: rnd(-0.9, 0.9), a: (soft ? 0.35 : 0.5) + depth * 0.4, dx: -rnd(2, 12) };
    }
    function frame(t) {
      if (!run) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      for (var i = 0; i < items.length; i++) {
        var p = items[i];
        p.y += p.vy * dt; p.x += (p.dx + Math.sin(t / 1000 * p.sp + p.ph) * p.sw * 0.5) * dt; p.r += p.vr * dt;
        if (p.y > H + 30 || p.x < -40) { items[i] = p = make(false); p.x = rnd(0, W * 1.1); }
        c.save(); c.globalAlpha = p.a; c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, 1 - 0.35 * Math.abs(Math.sin(t / 1400 * p.sp + p.ph)) * (p.k.indexOf("leaf") === 0 ? 1 : 0.35));
        KINDS[p.k](c, p.s); c.restore();
      }
      requestAnimationFrame(frame);
    }
    function start() { if (run) return; run = true; last = performance.now(); requestAnimationFrame(frame); }
    function stop() { run = false; }
    size(); for (var i = 0; i < N; i++) items.push(make(true));
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { var ow = W; size(); items.forEach(function (p) { if (ow) p.x = p.x / ow * W; }); }, 150); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es[0].isIntersecting && !document.hidden ? start() : stop(); }, { threshold: 0 }).observe(cv); else start();
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); });
  });
})();
