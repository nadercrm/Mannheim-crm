/* EENS ONE – Relaunch v2. Keine Tracker, keine externen Skripte. Alle Effekte nur über transform/opacity. */
(function () {
  "use strict";
  var doc = document.documentElement;
  // Videos und Effekte laufen immer direkt – auch wenn das System „Bewegung reduzieren“ meldet (Wunsch des Labels)
  var reduced = false;
  var desktop = matchMedia("(min-width: 900px)").matches;
  var finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var conn = navigator.connection || {};
  var saveData = conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || "");
  // Leichter Modus für Handys/Touch: keine scrollgekoppelten Effekte, nur ein Video gleichzeitig
  var lite = !desktop || !finePointer;
  if (!reduced) doc.classList.add("js");
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------- Intro (einmal pro Besuch): Logo, Venom kreist immer schneller, dann geht's auf die Seite ---------- */
  var introEl = document.querySelector(".intro"), introActive = false, introStart = performance.now(), INTRO_MS = 2900;
  var introEndHooks = [];
  (function () {
    if (!introEl) return;
    introEl.classList.add("intro-js");
    var seen = false;
    try { seen = sessionStorage.getItem("eens-intro") === "1"; } catch (e) {}
    // schon gesehen, oder Script kam so spät, dass sich das Intro per CSS bereits ausgeblendet hat
    if (seen || performance.now() > 3000) { introEl.classList.add("intro-gone"); return; }
    try { sessionStorage.setItem("eens-intro", "1"); } catch (e) {}
    introActive = true; doc.classList.add("intro-on");
    var endIntro = function () {
      if (!introActive) return;
      introActive = false; doc.classList.remove("intro-on");
      introEl.classList.add("intro-out");
      setTimeout(function () { introEl.classList.add("intro-gone"); }, 1000);
      introEndHooks.forEach(function (f) { f(); });
    };
    setTimeout(endIntro, INTRO_MS);
    ["pointerdown", "touchstart", "wheel", "keydown"].forEach(function (ev) { addEventListener(ev, endIntro, { passive: true }); });
  })();
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Text in Wörter teilen (Reveal & Scroll-Fill) ---------- */
  function splitWords(el, cls, inner) {
    var i = 0;
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            var o = document.createElement("span"); o.className = cls; o.style.setProperty("--i", i++);
            if (inner) { var s = document.createElement("span"); s.textContent = w; o.appendChild(s); } else o.textContent = w;
            frag.appendChild(o);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c);
      });
    })(el);
  }
  if (!reduced) {
    $$("[data-split]").forEach(function (el) { splitWords(el, "w", true); });
    $$("[data-fill]").forEach(function (el) { splitWords(el, "fw", false); });
    // Hero-Titel sofort einblenden
    var ht = $(".hero-title"); if (ht) requestAnimationFrame(function () { requestAnimationFrame(function () { ht.classList.add("in"); }); });
  }

  /* ---------- Reveals ---------- */
  if (!reduced && "IntersectionObserver" in window) {
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.06 });
    $$(".reveal, [data-split]").forEach(function (el) { rio.observe(el); });
  }

  /* ---------- Videos ---------- */
  // Hero: nur Desktop. Übrige Clips: auch mobil, aber erst in Sichtweite. Nie bei reduzierter Bewegung / Datensparmodus.
  var videoOK = !reduced && !saveData;
  // Höchstens 3 Videos gleichzeitig: es laufen die am stärksten sichtbaren, der Rest pausiert.
  var MAX_PLAYING = lite ? 1 : 3, ratios = new Map();
  function schedule() {
    var list = [];
    ratios.forEach(function (r, slot) { if (r > 0.35 && slot._v && !slot.hasAttribute("data-hover-only")) list.push([r, slot]); });
    list.sort(function (a, b) { return b[0] - a[0]; });
    var keep = new Set(list.slice(0, MAX_PLAYING).map(function (x) { return x[1]; }));
    ratios.forEach(function (r, slot) {
      if (!slot._v || slot.hasAttribute("data-hover-only")) return;
      if (keep.has(slot)) { if (slot._v.paused) safePlay(slot._v); } else if (!slot._v.paused) slot._v.pause();
    });
  }
  var visIO = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      ratios.set(e.target, e.isIntersecting ? e.intersectionRatio : 0);
      if (!e.isIntersecting && e.target._v) e.target._v.pause();
    });
    schedule();
  }, { threshold: [0, 0.35, 0.6, 0.9] }) : null;
  function safePlay(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function mountVideo(slot) {
    if (slot._v) return slot._v;
    var v = document.createElement("video");
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.preload = lite && !slot.hasAttribute("data-hero") ? "metadata" : "auto"; v.disablePictureInPicture = true;
    [["webm", "video/webm"], ["mp4", "video/mp4"]].forEach(function (s) {
      var src = document.createElement("source"); src.src = slot.dataset[s[0]]; src.type = s[1]; v.appendChild(src);
    });
    v.addEventListener("playing", function () { v.classList.add("is-playing"); }, { once: true });
    slot.appendChild(v); slot._v = v;
    if (visIO) { visIO.unobserve(slot); visIO.observe(slot); } else safePlay(v);
    return v;
  }
  function startVideos() {
    $$("[data-video-slot]").forEach(function (slot) {
      if (slot.hasAttribute("data-hero")) { if (desktop) mountVideo(slot); return; }
      if (slot.hasAttribute("data-hover") && desktop && finePointer) {
        // Artist-Karten: Video läuft beim Hover
        slot.setAttribute("data-hover-only", "");
        var card = slot.closest(".artist");
        card.addEventListener("pointerenter", function () { var v = mountVideo(slot); safePlay(v); });
        card.addEventListener("pointerleave", function () { if (slot._v) slot._v.pause(); });
        return;
      }
      if (slot.hasAttribute("data-hover")) slot.classList.add("touch-on");
      var lio = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { mountVideo(slot); lio.disconnect(); }
      }, { rootMargin: lite ? "120px 120px" : "250px 250px" });
      lio.observe(slot);
    });
  }
  if (videoOK) {
    var go = function () { setTimeout(startVideos, desktop ? 150 : 900); };
    if (document.readyState === "complete") go(); else addEventListener("load", go);
  }

  /* ---------- Topbar, Fortschritt, Hero, Parallax, Fill, Reel, Marquee: ein rAF-Takt ---------- */
  var bar = $("#topbar"), hero = $(".hero"), reel = $(".reel"), track = $("#reel-track"), prog = $(".progress");
  var solid = null, docH = 0;
  function measureDoc() { docH = document.documentElement.scrollHeight - innerHeight; }
  measureDoc(); addEventListener("load", measureDoc); addEventListener("resize", measureDoc);
  var px = (reduced || lite) ? [] : $$("[data-parallax]");
  var fills = reduced ? [] : $$(".fill-text .fw");
  var rows = (reduced || lite) ? [] : $$("[data-marquee]");
  var marqueeX = rows.map(function () { return 0; });
  var lastY = scrollY, vel = 0, ticking = false;

  function setupReel() {
    if (!reel || !track || reduced || !desktop) return;
    reel.classList.add("is-pinned");
    var dist = Math.max(0, track.scrollWidth - innerWidth);
    reel.style.setProperty("--reel-h", (innerHeight + dist) + "px");
    reel._dist = dist;
  }
  setupReel();
  addEventListener("resize", function () { desktop = matchMedia("(min-width: 900px)").matches; setupReel(); frame(); });

  function frame() {
    ticking = false;
    var y = scrollY, vh = innerHeight;
    var s2 = y > vh * 0.35; if (s2 !== solid) { solid = s2; bar.classList.toggle("is-solid", s2); }
    if (prog) prog.style.transform = "scaleX(" + (docH > 0 ? Math.min(1, y / docH) : 0).toFixed(4) + ")";
    if (reduced) return;
    if (hero && !lite && y < vh * 1.1) hero.style.setProperty("--hp", Math.min(1, Math.max(0, y / (vh * 0.9))).toFixed(3));
    px.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var c = r.top + r.height / 2 - vh / 2;
      el.style.transform = "translate3d(0," + Math.max(-60, Math.min(60, -c * parseFloat(el.dataset.parallax))).toFixed(1) + "px,0)";
    });
    if (fills.length) {
      var fr = fills[0].parentNode.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (vh * 0.85 - fr.top) / (fr.height + vh * 0.35)));
      var n = Math.round(p * fills.length);
      if (n !== fills._n) { fills._n = n; fills.forEach(function (w, i) { w.classList.toggle("on", i < n); w.classList.toggle("hot", i < n && i >= n - 3); }); }
    }
    if (reel && reel._dist) {
      var rr = reel.getBoundingClientRect();
      var rp = Math.min(1, Math.max(0, -rr.top / (rr.height - vh)));
      reel.style.setProperty("--tx", (-rp * reel._dist).toFixed(1) + "px");
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener("scroll", onScroll, { passive: true });
  frame();

  // Marquee: läuft nur, solange sichtbar; Scroll-Tempo beschleunigt und dreht die Richtung
  if (rows.length) {
    var mOn = false, mRaf = 0;
    var loop = function () {
      var y = scrollY; vel = vel * 0.9 + (y - lastY) * 0.1; lastY = y;
      rows.forEach(function (row, i) {
        var dir = parseFloat(row.dataset.marquee), w = row._w || (row._w = row.scrollWidth / 2);
        marqueeX[i] -= dir * (0.6 + Math.min(12, Math.abs(vel)) * 0.35) * (vel < -0.5 ? -1 : 1);
        if (marqueeX[i] <= -w) marqueeX[i] += w; if (marqueeX[i] > 0) marqueeX[i] -= w;
        row.style.transform = "translate3d(" + marqueeX[i].toFixed(1) + "px,0,0)";
      });
      mRaf = mOn ? requestAnimationFrame(loop) : 0;
    };
    new IntersectionObserver(function (es) {
      mOn = es[0].isIntersecting;
      if (mOn && !mRaf) { lastY = scrollY; mRaf = requestAnimationFrame(loop); }
    }).observe($(".marquee"));
  }

  /* ---------- Maus: Glow, Spotlight, Tilt + Holo, magnetische Buttons ---------- */
  if (finePointer && !reduced) {
    doc.classList.add("has-cursor");
    var glow = $(".cursor-glow"), gx = innerWidth / 2, gy = innerHeight / 2, cx = gx, cy = gy;
    addEventListener("pointermove", function (e) {
      gx = e.clientX; gy = e.clientY;

    }, { passive: true });
    var fRaf = 0;
    var follow = function () {
      cx += (gx - cx) * 0.14; cy += (gy - cy) * 0.14;
      glow.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
      if (hero && scrollY < innerHeight) { hero.style.setProperty("--mx", cx.toFixed(0) + "px"); hero.style.setProperty("--my", cy.toFixed(0) + "px"); }
      fRaf = (Math.abs(gx - cx) + Math.abs(gy - cy) > 0.5) ? requestAnimationFrame(follow) : 0;
    };
    addEventListener("pointermove", function () { if (!fRaf) fRaf = requestAnimationFrame(follow); }, { passive: true });

    $$("[data-tilt]").forEach(function (el) {
      var t = el.classList.contains("artist") ? $(".artist-img", el) : el;
      el.addEventListener("pointermove", function (e) {
        var r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        t.style.setProperty("--ry", ((x - 0.5) * 8).toFixed(2) + "deg");
        t.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
        t.style.setProperty("--hx", (x * 100).toFixed(1) + "%");
        t.style.setProperty("--hy", (y * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", function () { t.style.setProperty("--ry", "0deg"); t.style.setProperty("--rx", "0deg"); });
    });

    $$(".magnetic").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate3d(" + ((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + "px,0)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------- Spotify: Zwei-Klick-Lösung – iFrame erst nach ausdrücklichem Klick ---------- */
  var A = {
    eens: { n: "EENS", id: "3g49F3UXe5yHol0EzOYQRy", l: [["Spotify", "https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy"], ["Apple Music", "https://music.apple.com/de/artist/eens/1832702690"], ["YouTube Music", "https://music.youtube.com/@eens_official"], ["Instagram", "https://www.instagram.com/eens_official/"], ["TikTok", "https://www.tiktok.com/@eens.official"]] },
    nado: { n: "Nado", id: "6rwqTrNLO4Mo8DHc6JGeNd", l: [["Spotify", "https://open.spotify.com/artist/6rwqTrNLO4Mo8DHc6JGeNd"], ["Instagram", "https://www.instagram.com/eens_official/"], ["TikTok", "https://www.tiktok.com/@eens.official"]] }
  };
  var cur = "eens", consented = false, box = $("#player-box"), plat = $("#platforms"), gate = box && box.innerHTML;
  function renderPlayer() {
    var d = A[cur];
    plat.innerHTML = "";
    d.l.forEach(function (x) {
      var li = document.createElement("li"), a = document.createElement("a");
      a.href = x[1]; a.target = "_blank"; a.rel = "noopener";
      a.textContent = x[0] + (x[0] === "Spotify" ? " · Folgen ↗" : " ↗");
      li.appendChild(a); plat.appendChild(li);
    });
    if (consented) {
      var f = box.querySelector("iframe");
      if (!f) {
        f = document.createElement("iframe"); f.title = "Spotify-Player"; f.loading = "lazy";
        f.allow = "clipboard-write; encrypted-media; fullscreen; picture-in-picture";
        box.innerHTML = ""; box.appendChild(f);
      }
      f.src = "https://open.spotify.com/embed/artist/" + d.id + "?theme=0";
    } else {
      box.innerHTML = gate;
      $("#player-title").textContent = d.n + " auf Spotify";
      $("#player-direct").href = d.l[0][1];
      $("#player-load").addEventListener("click", function () { consented = true; renderPlayer(); });
    }
  }
  if (box && plat) {
    $$(".player-tab").forEach(function (t) {
      t.addEventListener("click", function () {
        $$(".player-tab").forEach(function (b) { b.setAttribute("aria-selected", String(b === t)); });
        cur = t.dataset.artist; renderPlayer();
      });
    });
    renderPlayer();
  }

  /* ---------- KI-Transparenz-Dialog ---------- */
  $$("[data-open-dialog]").forEach(function (a) {
    a.addEventListener("click", function (e) { var d = document.getElementById(a.dataset.openDialog); if (d && d.showModal) { e.preventDefault(); d.showModal(); } });
  });
  $$("[data-close-dialog]").forEach(function (b) { b.addEventListener("click", function () { b.closest("dialog").close(); }); });
  $$("dialog").forEach(function (d) { d.addEventListener("click", function (e) { if (e.target === d) d.close(); }); });
  if (location.hash === "#transparenz") { var td = $("#transparenz"); if (td && td.showModal) td.showModal(); }

  /* ================= Effekte v3 ================= */
  var fxMouse = finePointer && desktop;

  /* ---------- Butterweiches Scrollen (nur Maus/Trackpad am Desktop) ---------- */
  var smooth = { on: false, y: scrollY, t: scrollY, raf: 0 };
  var menuOpen = false;
  function maxScroll() { return document.documentElement.scrollHeight - innerHeight; }
  function smoothStep() {
    smooth.y += (smooth.t - smooth.y) * 0.11;
    if (Math.abs(smooth.t - smooth.y) < 0.5) { smooth.y = smooth.t; scrollTo(0, smooth.y); smooth.on = false; smooth.raf = 0; return; }
    scrollTo(0, smooth.y);
    smooth.raf = requestAnimationFrame(smoothStep);
  }
  function smoothTo(y) {
    y = Math.max(0, Math.min(maxScroll(), y));
    if (!fxMouse) { scrollTo({ top: y, behavior: "smooth" }); return; }
    if (!smooth.on) { smooth.y = scrollY; smooth.on = true; }
    smooth.t = y;
    if (!smooth.raf) smooth.raf = requestAnimationFrame(smoothStep);
  }
  if (fxMouse) {
    addEventListener("wheel", function (e) {
      if (e.ctrlKey || menuOpen || e.defaultPrevented) return;
      if (document.querySelector("dialog[open]")) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      var d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
      if (!smooth.on) { smooth.y = scrollY; smooth.t = scrollY; smooth.on = true; }
      smooth.t = Math.max(0, Math.min(maxScroll(), smooth.t + d));
      if (!smooth.raf) smooth.raf = requestAnimationFrame(smoothStep);
    }, { passive: false });
    // Tastatur, Scrollbalken usw. bleiben nativ: Zielwert nachziehen
    addEventListener("scroll", function () { if (!smooth.on) { smooth.y = smooth.t = scrollY; } }, { passive: true });
  }
  // Anker-Links weich ansteuern
  $$('a[href^="#"]').forEach(function (a) {
    if (a.hasAttribute("data-open-dialog")) return;
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href").slice(1);
      var el = id ? document.getElementById(id) : null;
      if (!el && id !== "top") return;
      e.preventDefault();
      if (menuOpen) closeMenu(true);
      var y = id === "top" ? 0 : el.getBoundingClientRect().top + scrollY - 60;
      smoothTo(y);
      if (history.replaceState) history.replaceState(null, "", "#" + id);
    });
  });

  /* ---------- Mega-Menü ---------- */
  var mBtn = $(".menu-btn"), mega = $("#mega"), mImgs = $$(".mega-media img");
  function openMenu() {
    menuOpen = true; mega.hidden = false;
    mImgs.forEach(function (im) { if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute("data-src"); } });
    requestAnimationFrame(function () { doc.classList.add("menu-open"); });
    mBtn.setAttribute("aria-expanded", "true"); mBtn.setAttribute("aria-label", "Menü schließen"); $(".menu-txt", mBtn).textContent = "Schließen";
    var first = $(".mega-nav a", mega); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 50);
  }
  function closeMenu(keepFocus) {
    menuOpen = false; doc.classList.remove("menu-open");
    mBtn.setAttribute("aria-expanded", "false"); mBtn.setAttribute("aria-label", "Menü öffnen"); $(".menu-txt", mBtn).textContent = "Menü";
    setTimeout(function () { if (!menuOpen) mega.hidden = true; }, 520);
    if (!keepFocus) mBtn.focus({ preventScroll: true });
  }
  if (mBtn && mega) {
    mBtn.addEventListener("click", function () { menuOpen ? closeMenu() : openMenu(); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && menuOpen) closeMenu(); });
    $$(".mega-nav a").forEach(function (a) {
      var show = function () { mImgs.forEach(function (im, i) { im.classList.toggle("on", String(i) === a.dataset.img); }); };
      a.addEventListener("pointerenter", show); a.addEventListener("focus", show);
    });
    $$(".mega-foot a").forEach(function (a) { a.addEventListener("click", function () { closeMenu(true); }); });
  }

  /* ---------- Nach oben ---------- */
  var toTop = $(".to-top");
  if (toTop) {
    var topShown = false;
    addEventListener("scroll", function () {
      var s = scrollY > innerHeight * 1.2;
      if (s !== topShown) { topShown = s; toTop.classList.toggle("show", s); }
    }, { passive: true });
    toTop.addEventListener("click", function () { smoothTo(0); });
  }

  /* ---------- Eigener Cursor (Maus) + Venom (Maus und Touch) ---------- */
  var touchVenom = !fxMouse && !saveData && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
  if (fxMouse || touchVenom) {
    var isTouch = !fxMouse;
    var cur = $(".cur"), dot = $(".cur-dot"), ring = $(".cur-ring"), lab = $(".cur-label");
    var mx = -100, my = -100, rx = -100, ry = -100, cRaf = 0;
    if (isTouch) doc.classList.add("fx-venom");
    if (fxMouse) {
    doc.classList.add("fx-cursor");
    var loopCur = function () {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
      ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      cRaf = (Math.abs(mx - rx) + Math.abs(my - ry) > 0.3) ? requestAnimationFrame(loopCur) : 0;
    };
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX; my = e.clientY;
      cur.classList.remove("hidden");
      if (!cRaf) cRaf = requestAnimationFrame(loopCur);
      venomMove();
    }, { passive: true });
    document.addEventListener("mouseleave", function () { cur.classList.add("hidden"); mx = my = -100; venomKick(); });
    document.addEventListener("pointerover", function (e) {
      var t = e.target.closest ? e.target.closest("[data-cursor], a, button, summary, [role=tab]") : null;
      var l = t && t.getAttribute("data-cursor");
      cur.classList.toggle("label", !!l);
      cur.classList.toggle("hover", !!t && !l);
      if (l) lab.textContent = l;
    });
    }

    // ================= Venom-Wesen =================
    // Eine dauerhafte, flüssige Symbionten-Masse (WebGL2-Shader, Signed Distance Fields):
    // - beim Scrollen schnellt sie wie in 3D auf den Betrachter zu (größer, tieferer Schatten),
    // - kriecht dann zum wichtigsten Klickziel im Bild (Spotify / Shop) und umschlingt es,
    // - greift mit Ranken nach Maus (Desktop) bzw. Finger (Handy), wenn man in die Nähe kommt.
    var cv = $(".venom"), gl = null;
    try { gl = cv.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true, failIfMajorPerformanceCaveat: true }); } catch (e) {}
    if (gl && !/[?&]venom=force/.test(location.search)) {
      try {
        var dbg = gl.getExtension("WEBGL_debug_renderer_info");
        var rend = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
        if (/swiftshader|llvmpipe|software|basic render/i.test(rend)) gl = null;
      } catch (e) {}
    }
    if (!gl && /[?&]venom=force/.test(location.search)) {
      try { gl = cv.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true }); } catch (e) {}
    }
    var MAXSEG = 96, seg = new Float32Array(MAXSEG * 4), rad = new Float32Array(MAXSEG * 4), nSeg = 0, grp = 0;
    var dprBase = isTouch ? 0.85 : Math.min(1.35, devicePixelRatio || 1);
    var dpr = introActive ? Math.min(2, devicePixelRatio || 1) : dprBase, glProg, uLoc = {}; // Intro: volle Schärfe
    var hoverTargets = $$(".btn, .pill, .menu-btn, .to-top, .player-tab");
    // Klickziele, zu denen die Masse beim Scrollen zieht (Reihenfolge = Priorität bei Gleichstand)
    // Hauptziele: Spotify und Teilen (Shop ist Nebensache und wird nicht angesteuert)
    var guideTargets = $$('.hero-ctas .btn, #player-direct, .reel-cta .btn, .link-row a[href*="open.spotify.com"], .link-row [data-share], .about .link-row .btn');
    var fallbackTarget = isTouch ? $(".dock-spotify") : $(".topbar .pill");
    var distToRect = function (r, x, y) {
      var dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      return Math.sqrt(dx * dx + dy * dy);
    };
    var vRaf = 0, vT = 0, vLast = 0, frameSkip = 0;
    var T = null, heldEl = null;                 // aktuelles Ziel-Element
    var grab = false;                             // Maus/Finger wird umschlungen
    var Px = innerWidth / 2, Py = innerHeight / 2; // Körper der Masse
    var Z = 1, Zt = 0, vel = 0, lastSY = scrollY;   // 3D-Ausfall (Z: 0 ruhig .. 1 ganz nah)
    var grabS = 0, alive = 0, ex = 0, ey = 0;

    function pickGuide() {
      var best = null, bs = Infinity, vh = innerHeight, mid = vh * 0.5;
      for (var i = 0; i < guideTargets.length; i++) {
        var el = guideTargets[i];
        if (!el.offsetParent) continue;
        var r = el.getBoundingClientRect();
        if (r.width === 0 || r.bottom < vh * 0.08 || r.top > vh * 0.9) continue;
        var sc = Math.abs((r.top + r.bottom) / 2 - mid) + i * 4;
        if (sc < bs) { bs = sc; best = el; }
      }
      return best || (fallbackTarget && fallbackTarget.offsetParent !== null ? fallbackTarget : null);
    }
    // Ruhige Zielwahl: das aktuelle Ziel bleibt, solange es gut sichtbar ist.
    // Ein neues Ziel wird erst übernommen, wenn es 450 ms lang durchgehend das beste ist.
    var guideCur = null, candEl = null, candSince = 0;
    function inBand(el, lo, hi) {
      if (!el || !el.offsetParent) return false;
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.bottom > innerHeight * lo && r.top < innerHeight * hi;
    }
    function stableGuide(now) {
      var best = pickGuide();
      if (!guideCur || !inBand(guideCur, 0.04, 0.96)) { guideCur = best; candEl = null; return guideCur; }
      if (best === guideCur) { candEl = null; return guideCur; }
      if (best !== candEl) { candEl = best; candSince = now; }
      else if (now - candSince > 450) { guideCur = best; candEl = null; }
      return guideCur;
    }
    function pickHover() {
      var best = null, bd = 170;
      for (var i = 0; i < hoverTargets.length; i++) {
        var el = hoverTargets[i];
        if (!el.offsetParent && el.className.indexOf("to-top") < 0) continue;
        var r = el.getBoundingClientRect();
        if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue;
        var d = distToRect(r, mx, my);
        if (d < bd) { bd = d; best = el; }
      }
      return best;
    }
    function pickNearestCTA() {
      var best = null, bd = Infinity, list = guideTargets.concat($$(".dock-btn"));
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        if (!el.offsetParent) continue;
        var r = el.getBoundingClientRect();
        if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue;
        var d = distToRect(r, mx, my);
        if (d < bd) { bd = d; best = el; }
      }
      return best;
    }
    function setHeld(el) {
      if (heldEl === el) return;
      if (heldEl) heldEl.classList.remove("venom-held");
      heldEl = el; if (el) el.classList.add("venom-held");
    }
    var vStarted = false;
    function venomKick() { if (gl && vStarted && !vRaf && !document.hidden) { vLast = performance.now(); vRaf = requestAnimationFrame(venomDraw); } }
    function venomMove() { venomKick(); } // Mausbewegung: Zielwahl passiert im Frame

    if (gl) {
      var VS = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
      var FS = [
        "#version 300 es",
        "precision highp float;",
        "uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform int uN;uniform float uZ;",
        "uniform vec4 uSeg[" + MAXSEG + "];uniform vec4 uRad[" + MAXSEG + "];",
        "out vec4 o;",
        "float cap(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}",
        "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}",
        "float map(vec2 p){float d=1e5,gd=1e5,g=-1.;for(int i=0;i<" + MAXSEG + ";i++){if(i>=uN)break;if(uRad[i].z!=g){d=smin(d,gd,6.);gd=1e5;g=uRad[i].z;}gd=min(gd,cap(p,uSeg[i].xy,uSeg[i].zw,uRad[i].x,uRad[i].y));}return smin(d,gd,6.);}",
        "void main(){",
        " vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr;",
        " float d=map(p);",
        // Schatten: je näher (uZ), desto größer und weicher -> 3D-Eindruck
        " float sr=16.+34.*uZ;",
        " if(d>sr){o=vec4(0.);return;}",
        " float sh=(1.-smoothstep(0.,sr,d))*(.42+.2*uZ)*step(0.,d);",
        " if(d>1.){o=vec4(0.,0.,0.,sh);return;}",
        " float e=.35;vec2 gd=vec2(map(p+vec2(e,0.))-map(p-vec2(e,0.)),map(p+vec2(0.,e))-map(p-vec2(0.,e)))/(2.*e);",
        " float th=4.2+3.*uZ;float x=clamp(-d,0.,th);float h=sqrt(max(th*th-(th-x)*(th-x),1e-3));",
        " vec3 N=normalize(vec3(gd*(th-x)/h,1.));",
        " vec3 V=vec3(0.,0.,1.);",
        " vec3 L1=normalize(vec3(-.5,-.65,.58));vec3 L2=normalize(vec3(.8,.35,.5));",
        " float s1=pow(max(dot(reflect(-L1,N),V),0.),90.);",
        " float s1b=pow(max(dot(reflect(-L1,N),V),0.),12.);",
        " float s2=pow(max(dot(reflect(-L2,N),V),0.),30.);",
        " float fr=pow(1.-N.z,3.);",
        " float env=smoothstep(.55,.9,N.y*-.8+N.x*-.3+.5)*.10+exp(-pow((N.x*.9-N.y*.4-.35+.05*sin(uTime*.6))*7.,2.))*.12;",
        " vec3 col=vec3(.004,.005,.007);",
        " col+=env*vec3(.85,.9,1.);",
        " col+=s1b*vec3(.08,.085,.1);",
        " col+=s1*vec3(1.)*(1.3+.6*uZ);",
        " col+=s2*vec3(.5,.62,1.)*.45;",
        " col+=fr*mix(vec3(.38,.42,.75),vec3(.62,.4,.8),.5+.5*sin(uTime*.8+p.x*.02))*.5;",
        " float a=clamp(.5-d*uDpr,0.,1.);",
        " o=vec4(col*a,a)+vec4(0.,0.,0.,sh*(1.-a));",
        "}"].join("\n");
      var mk = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); } return s; };
      try {
        glProg = gl.createProgram();
        gl.attachShader(glProg, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(glProg, mk(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(glProg);
        if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(glProg));
        gl.useProgram(glProg);
        var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(glProg, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ["uRes", "uDpr", "uTime", "uN", "uSeg", "uRad", "uZ"].forEach(function (n) { uLoc[n] = gl.getUniformLocation(glProg, n); });
        gl.clearColor(0, 0, 0, 0);
      } catch (e) { gl = null; }
    }
    // Zeichenfläche exakt auf den sichtbaren Bereich legen (nicht 100vh: auf dem Handy ändert die Adressleiste die Höhe)
    var cvW = 0, cvH = 0;
    var sizeCanvas = function () {
      if (!gl) return;
      cvW = innerWidth; cvH = innerHeight;
      cv.style.width = cvW + "px"; cv.style.height = cvH + "px";
      cv.width = Math.round(cvW * dpr); cv.height = Math.round(cvH * dpr); gl.viewport(0, 0, cv.width, cv.height);
    };
    if (window.visualViewport) visualViewport.addEventListener("resize", sizeCanvas);
    sizeCanvas(); addEventListener("resize", sizeCanvas);

    var bez = function (p0, p1, p2, p3, t) {
      var u = 1 - t;
      return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
              u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
    };
    var bx0, by0, bx1, by1; // Bounding-Box für den Scissor
    function addSeg(ax, ay, bx, by, ra, rb) {
      if (nSeg >= MAXSEG) return;
      seg[nSeg * 4] = ax; seg[nSeg * 4 + 1] = ay; seg[nSeg * 4 + 2] = bx; seg[nSeg * 4 + 3] = by;
      rad[nSeg * 4] = ra; rad[nSeg * 4 + 1] = rb; rad[nSeg * 4 + 2] = grp; nSeg++;
      var m = Math.max(ra, rb);
      bx0 = Math.min(bx0, ax - m, bx - m); bx1 = Math.max(bx1, ax + m, bx + m);
      by0 = Math.min(by0, ay - m, by - m); by1 = Math.max(by1, ay + m, by + m);
    }
    // Punkt auf dem Rand eines Pill-Buttons (u = 0..1 einmal herum), leicht nach außen versetzt
    function rimPoint(r, u, out) {
      var w = r.width, h = r.height, rr = Math.min(h / 2, w / 2), sw = w - 2 * rr;
      var per = 2 * sw + 2 * Math.PI * rr, s = ((u % 1) + 1) % 1 * per, R2 = rr + out;
      var cx1 = r.left + rr, cx2 = r.right - rr, cy = r.top + h / 2;
      if (s < sw) return [cx1 + s, cy - R2];
      s -= sw;
      if (s < Math.PI * rr) { var a = -Math.PI / 2 + s / rr; return [cx2 + Math.cos(a) * R2, cy + Math.sin(a) * R2]; }
      s -= Math.PI * rr;
      if (s < sw) return [cx2 - s, cy + R2];
      s -= sw; var b = Math.PI / 2 + s / rr; return [cx1 + Math.cos(b) * R2, cy + Math.sin(b) * R2];
    }

    function venomDraw(now) {
      var dt = Math.min(50, now - vLast) / 1000; vLast = now; vT += dt;
      var t = vT;
      if (cvW !== innerWidth || cvH !== innerHeight) sizeCanvas();
      if (introActive) { drawIntro(now, t); vRaf = requestAnimationFrame(venomDraw); return; }
      // Ziel bestimmen: Maus nah an Button > gehaltener Finger > wichtigstes Klickziel im Bild
      var hov = (!isTouch && mx > -50) ? pickHover() : null;
      if (menuOpen) { T = null; grab = false; }
      else if (hov) { T = hov; grab = true; }
      else if (isTouch && touchHeld) { T = touchTarget; grab = true; }
      else { T = stableGuide(now); grab = false; }
      setHeld(menuOpen ? null : T);
      // Scroll-Tempo -> 3D-Ausfall zum Betrachter
      var sy = scrollY; vel = vel * 0.8 + (sy - lastSY) * 0.2; lastSY = sy;
      Zt = Math.min(1, Math.abs(vel) / (isTouch ? 26 : 34));
      Z += (Zt - Z) * Math.min(1, dt * (Zt > Z ? (isTouch ? 3.5 : 7) : 2.2));
      grabS += ((grab ? 1 : 0) - grabS) * Math.min(1, dt * (grab ? 4 : 5));
      alive += ((T ? 1 : 0) - alive) * Math.min(1, dt * (T ? 2.5 : 4));

      if (cvW !== innerWidth || cvH !== innerHeight) sizeCanvas();
      if (!isTouch) cur.classList.toggle("venom-on", grabS > 0.3);
      if (alive < 0.01 && !T) { gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); vRaf = 0; return; }

      var r = T ? T.getBoundingClientRect() : null;
      if (!r) { gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); vRaf = requestAnimationFrame(venomDraw); return; }
      // Andockpunkt am Button: zum Greifpunkt hin, sonst obere linke Rundung
      ex += (mx - ex) * Math.min(1, dt * 14); ey += (my - ey) * Math.min(1, dt * 14);
      if (grabS < 0.02) { ex = mx; ey = my; }
      var Ax, Ay;
      if (grab) { Ax = Math.max(r.left + 14, Math.min(r.right - 14, ex)); Ay = Math.max(r.top + 4, Math.min(r.bottom - 4, ey)); }
      else { Ax = r.left + r.width * (0.5 + 0.06 * Math.sin(t * 0.5)); Ay = r.top - 2; } // Körper sitzt mittig oben auf dem Button
      // Körper folgt mit Federträgheit -> sichtbares "Hinziehen"
      var k = Math.min(1, dt * (Z > 0.2 ? 2.6 : 3.4));
      var Tx = Ax + (innerWidth * 0.5 - Ax) * 0.55 * Z, Ty = Ay + (innerHeight * 0.48 - Ay) * 0.55 * Z;
      Px += (Tx - Px) * k; Py += (Ty - Py) * k;
      var travel = Math.sqrt((Ax - Px) * (Ax - Px) + (Ay - Py) * (Ay - Py));

      // 3D: Masse kommt dem Betrachter entgegen -> Ausdehnung um die Bildschirmmitte
      var S = (1 + 0.85 * Z) * alive, cX = innerWidth / 2, cY = innerHeight / 2, zoom = 1 + 0.06 * Z;
      var Pzx = cX + (Px - cX) * zoom, Pzy = cY + (Py - cY) * zoom;
      var TK = isTouch ? 1.35 : 1;

      nSeg = 0; grp = 0; bx0 = by0 = 1e9; bx1 = by1 = -1e9;
      // Körper (atmend, beim Scrollen stark anschwellend)
      var br = ((11 + 2 * Math.sin(t * 2.3)) * TK + 38 * Z) * alive;
      addSeg(Pzx - 8 * S, Pzy - 2 * Z * Math.sin(t * 3), Pzx + 8 * S, Pzy + 2 * Math.sin(t * 1.7), br, br * 0.9);
      // Ausläufer rund um den Körper: in Ruhe kurze Stacheln, beim Ausfall lange, peitschende Arme
      var NP = grabS > 0.02 ? 3 : 6;
      for (var pj = 0; pj < NP; pj++) {
        grp++;
        var pa = pj * 6.2832 / NP + t * 0.35 + 0.4 * Math.sin(t * 0.9 + pj * 1.3);
        var zj = Z * (0.6 + 0.4 * Math.sin(pj * 2.1 + 1));
        var plen = ((7 + 5 * Math.sin(t * 1.8 + pj)) * (1 - Z) + (55 + 85 * zj) * Z) * alive;
        var cvv = 0.5 * Math.sin(t * 2.4 + pj * 1.7);
        var pq = [Pzx + Math.cos(pa) * br * 0.7, Pzy + Math.sin(pa) * br * 0.7];
        for (var pk = 1; pk <= 4; pk++) {
          var pf = pk / 4, ang = pa + cvv * pf;
          var pp = [Pzx + Math.cos(ang) * (br * 0.7 + plen * pf), Pzy + Math.sin(ang) * (br * 0.7 + plen * pf)];
          var pr1 = (br * 0.42) * Math.pow(1 - (pk - 1) / 4, 1.2) + 1.2 * TK, pr2 = (br * 0.42) * Math.pow(1 - pf, 1.2) + 1.2 * TK;
          addSeg(pq[0], pq[1], pp[0], pp[1], pr1, pr2); pq = pp;
        }
      }

      // Zug zum Ziel, solange der Körper unterwegs ist
      if (travel > 6) {
        grp++;
        var dx = Ax - Pzx, dy = Ay - Pzy, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L;
        for (var j = 0; j < 3; j++) {
          grp++;
          var off = (j - 1) * 10 * S, q = [Pzx + nx * off, Pzy + ny * off];
          var c1 = [Pzx + dx * 0.33 + nx * (off * 2.2 + Math.sin(t * 2 + j) * 14), Pzy + dy * 0.33 + ny * (off * 2.2 + Math.sin(t * 2 + j) * 14)];
          var c2 = [Pzx + dx * 0.7 + nx * Math.cos(t * 1.7 + j) * 12, Pzy + dy * 0.7 + ny * Math.cos(t * 1.7 + j) * 12];
          for (var kk = 1; kk <= 7; kk++) {
            var tt = kk / 7, pt = bez([Pzx, Pzy], c1, c2, [Ax, Ay], tt);
            var ra = (1 - (kk - 1) / 7 * 0.65) * 6.2 * S * TK, rb = (1 - kk / 7 * 0.65) * 6.2 * S * TK;
            addSeg(q[0], q[1], pt[0], pt[1], ra, rb); q = pt;
          }
        }
      }

      if (grabS > 0.02) {
        // Ranken greifen nach Maus / Finger und schlingen sich darum
        var s = grabS * alive;
        var vx = ex - Ax, vy = ey - Ay, len = Math.sqrt(vx * vx + vy * vy) || 1, gx = -vy / len, gy = vx / len;
        grp++;
        var ringR = (isTouch ? 26 : 15) + 2.5 * Math.sin(t * 3.2), arc = 5.6 * s, steps = isTouch ? 10 : 12, a0 = t * 1.6;
        var prx = ex + Math.cos(a0) * ringR, pry = ey + Math.sin(a0) * ringR;
        for (var i = 1; i <= steps; i++) {
          var aa = a0 + arc * i / steps, rrr = ringR + 1.8 * Math.sin(t * 5 + i);
          var px = ex + Math.cos(aa) * rrr, py = ey + Math.sin(aa) * rrr;
          var thk = (1.4 + 1.3 * Math.sin(i / steps * 3.14)) * TK * s + 0.4;
          addSeg(prx, pry, px, py, thk, thk); prx = px; pry = py;
        }
        var NT = isTouch ? 4 : 5, ns = 8;
        for (i = 0; i < NT; i++) {
          var ph = i * 6.2832 / NT, spread = (i - (NT - 1) / 2) * 9;
          var p0 = [Ax + gx * spread, Ay + gy * spread];
          var orbit = t * 1.35 + ph, rr2 = ringR + 1;
          var end = [ex + Math.cos(orbit) * rr2, ey + Math.sin(orbit) * rr2];
          var fan = (i - (NT - 1) / 2) * (10 + len * 0.16);
          var w1 = fan + Math.sin(t * 1.7 + ph * 1.7) * (12 + len * 0.08), w2 = Math.cos(t * 1.5 + ph) * 22;
          var p1 = [p0[0] + vx * 0.38 + gx * w1, p0[1] + vy * 0.38 + gy * w1];
          var p2 = [ex + Math.cos(orbit - 2.1) * (rr2 + 30) + gx * w2 * 0.5, ey + Math.sin(orbit - 2.1) * (rr2 + 30) + gy * w2 * 0.5];
          var reach = Math.max(0, Math.min(1, s * 1.25 - i * 0.04));
          if (reach <= 0) continue;
          grp++;
          var qq = p0;
          for (var m = 1; m <= ns; m++) {
            var t2 = reach * m / ns, pt2 = bez(p0, p1, p2, end, t2);
            var wv = Math.sin(t2 * 9.4 - t * 3.2 + ph) * 5.5 * s * Math.sin(Math.min(1, t2) * 3.1416);
            pt2 = [pt2[0] + gx * wv, pt2[1] + gy * wv];
            var r1 = Math.pow(1 - (m - 1) / ns, 1.5) * 5.6 * TK * s + 0.8 * TK, r2 = Math.pow(1 - m / ns, 1.5) * 5.6 * TK * s + 0.8 * TK;
            addSeg(qq[0], qq[1], pt2[0], pt2[1], r1, r2); qq = pt2;
          }
        }
      } else {
        // Ruhezustand: Stränge umschlingen den Button und kriechen langsam um ihn herum
        var hold = alive * Math.max(0, 1 - travel / 120);
        if (hold > 0.02) {
          for (var w = 0; w < 4; w++) {
            grp++;
            var u0 = 0.86 + w * 0.27 + t * (0.03 + w * 0.01) * (w % 2 ? -1 : 1), ul = (0.24 + 0.06 * Math.sin(t * 0.9 + w)) * hold, sN = 9;
            var prev = rimPoint(r, u0, 1.5);
            for (var z = 1; z <= sN; z++) {
              var uu = u0 + ul * z / sN, pz = rimPoint(r, uu, 1.5 + 1.2 * Math.sin(t * 3 + z + w));
              var prof = Math.sin(Math.PI * (z - 0.5) / sN);
              var tk = (1.4 + 4.4 * prof) * hold * S * TK;
              addSeg(prev[0], prev[1], pz[0], pz[1], tk, tk); prev = pz;
            }
          }
          // ein hängender Faden mit Tropfen unter dem Button
          grp++;
          var hx = rimPoint(r, 0.62 + 0.03 * Math.sin(t * 0.8), 1)[0], hy = r.bottom + 1;
          var hl = (16 + 9 * Math.sin(t * 1.3)) * hold;
          addSeg(hx, hy, hx + Math.sin(t * 1.1) * 3, hy + hl, 3.6 * hold * TK, 1.6 * hold * TK);
          addSeg(hx + Math.sin(t * 1.1) * 3, hy + hl + 3, hx + Math.sin(t * 1.1) * 3, hy + hl + 3, 4.4 * hold * TK, 4.4 * hold * TK);
        }
      }

      // Bildrate: im Ruhezustand auf dem Handy jedes zweite Bild auslassen (Akku)
      var settled = travel < 2 && Z < 0.03 && grabS < 0.02;
      if (settled && (frameSkip++ & 1)) { vRaf = requestAnimationFrame(venomDraw); return; }

      flush(t, Z);
      vRaf = requestAnimationFrame(venomDraw);
    }
    // Zeichnen: erst jetzt löschen (übersprungene Bilder lassen das letzte Bild stehen, nichts flackert)
    function flush(t, Zv) {
      gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT);
      var pad = 20 + 34 * Zv;
      var minx = bx0 - pad, maxx = bx1 + pad, miny = by0 - pad, maxy = by1 + pad;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.max(0, Math.floor(minx * dpr)), Math.max(0, Math.floor((innerHeight - maxy) * dpr)), Math.max(1, Math.ceil((maxx - minx) * dpr)), Math.max(1, Math.ceil((maxy - miny) * dpr)));
      gl.uniform2f(uLoc.uRes, cv.width, cv.height); gl.uniform1f(uLoc.uDpr, dpr); gl.uniform1f(uLoc.uTime, t); gl.uniform1f(uLoc.uZ, Zv);
      gl.uniform1i(uLoc.uN, nSeg); gl.uniform4fv(uLoc.uSeg, seg); gl.uniform4fv(uLoc.uRad, rad);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // Intro: Masse kreist mit Schweif immer schneller um das Logo und greift zwischendurch nach ihm
    var introLogo = $(".intro-logo"), iPx = 0, iPy = 0;
    function drawIntro(now, t) {
      var lr = introLogo ? introLogo.getBoundingClientRect() : { left: innerWidth / 2 - 150, top: innerHeight / 2 - 90, width: 300, height: 180 };
      var lcx = lr.left + lr.width / 2, lcy = lr.top + lr.height / 2;
      var rx = Math.min(lr.width * 0.6, innerWidth * 0.44), ry = Math.min(lr.height * 0.85, innerHeight * 0.3);
      var ti = (now - introStart) / 1000;
      var grow = Math.max(0, Math.min(1, (ti - 0.55) / 0.5));
      var tv = Math.max(0, ti - 0.55);
      var ang = -1.6 + 2.2 * tv + 3.0 * tv * tv;              // Winkel: Beschleunigung
      var speed = 2.2 + 6.0 * tv;                              // rad/s
      var TK = isTouch ? 1.2 : 1.45, Zi = 0.15 + 0.45 * Math.min(1, ti / (INTRO_MS / 1000));
      var bxp = lcx + Math.cos(ang) * rx, byp = lcy + Math.sin(ang) * ry;
      if (grow <= 0) { iPx = bxp; iPy = byp; gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); return; }
      nSeg = 0; grp = 0; bx0 = by0 = 1e9; bx1 = by1 = -1e9;
      // Kopf
      var hr = (10 + 2 * Math.sin(t * 6)) * TK * grow * (1 + 0.35 * Zi);
      addSeg(bxp, byp, bxp, byp, hr, hr);
      // Schweif entlang der Bahn – wird mit dem Tempo länger
      grp++;
      var NTL = 14, dA = (0.07 + 0.022 * speed) * grow, prev = [bxp, byp];
      for (var i = 1; i <= NTL; i++) {
        var a2 = ang - dA * i, wob = Math.sin(t * 7 + i * 0.9) * 4 * grow;
        var px2 = lcx + Math.cos(a2) * (rx + wob), py2 = lcy + Math.sin(a2) * (ry + wob);
        var r1 = hr * Math.pow(1 - (i - 1) / NTL, 1.1) * 0.85 + 0.8, r2 = hr * Math.pow(1 - i / NTL, 1.1) * 0.85 + 0.8;
        addSeg(prev[0], prev[1], px2, py2, r1, r2); prev = [px2, py2];
      }
      // zwei Ranken greifen nach innen zum Logo
      for (var j = 0; j < 2; j++) {
        grp++;
        var reach = (0.45 + 0.25 * Math.sin(t * 2.3 + j * 2)) * grow;
        var tx = bxp + (lcx - bxp) * reach + Math.sin(t * 3 + j) * 10, ty = byp + (lcy - byp) * reach + Math.cos(t * 2.6 + j) * 8;
        var q = [bxp, byp];
        for (var k2 = 1; k2 <= 5; k2++) {
          var f = k2 / 5, w = Math.sin(f * 3.14) * (j ? -9 : 9);
          var nx2 = -(ty - byp), ny2 = tx - bxp, nl = Math.sqrt(nx2 * nx2 + ny2 * ny2) || 1;
          var pp = [bxp + (tx - bxp) * f + nx2 / nl * w, byp + (ty - byp) * f + ny2 / nl * w];
          addSeg(q[0], q[1], pp[0], pp[1], hr * 0.45 * (1 - (k2 - 1) / 5) + 0.8, hr * 0.45 * (1 - f) + 0.8); q = pp;
        }
      }
      iPx = bxp; iPy = byp;
      flush(t, Zi);
    }
    // Ende des Intros: Masse springt vom Logo los (3D-Ausfall) und rankt sich an den ersten Button
    introEndHooks.push(function () {
      if (!gl) return;
      if (iPx || iPy) { Px = iPx; Py = iPy; }
      if (dpr !== dprBase) { dpr = dprBase; sizeCanvas(); }
      Z = 1; alive = 1; venomKick();
    });

    // Touch: Finger halten -> Masse greift vom nächsten Klickziel nach dem Finger; Wischen -> sie bleibt am Ziel
    var touchHeld = false, touchTarget = null, tStart = null;
    if (isTouch && gl) {
      var pressTimer = 0, releaseTimer = 0;
      addEventListener("touchstart", function (e) {
        clearTimeout(pressTimer);
        if (menuOpen || e.touches.length > 1) return;
        var tc = e.touches[0]; tStart = [tc.clientX, tc.clientY];
        pressTimer = setTimeout(function () {
          if (!tStart) return;
          mx = tStart[0]; my = tStart[1];
          touchTarget = pickNearestCTA(); touchHeld = !!touchTarget;
          clearTimeout(releaseTimer); venomKick();
        }, 450);
      }, { passive: true });
      addEventListener("touchmove", function (e) {
        if (!tStart) return;
        var tc = e.touches[0];
        if (touchHeld) { mx = tc.clientX; my = tc.clientY; }
        if (Math.abs(tc.clientX - tStart[0]) + Math.abs(tc.clientY - tStart[1]) > 12) {
          tStart = null; clearTimeout(pressTimer);
          if (touchHeld) { clearTimeout(releaseTimer); releaseTimer = setTimeout(function () { touchHeld = false; }, 250); }
        }
      }, { passive: true });
      addEventListener("touchend", function () {
        tStart = null; clearTimeout(pressTimer);
        if (touchHeld) { clearTimeout(releaseTimer); releaseTimer = setTimeout(function () { touchHeld = false; }, 900); }
      }, { passive: true });
      addEventListener("touchcancel", function () { tStart = null; clearTimeout(pressTimer); touchHeld = false; }, { passive: true });
    }
    // Start bei der ersten Interaktion (Scrollen, Maus, Finger, Taste): die Masse taucht aus der
    // Bildmitte auf (Z = 1) und kriecht zum ersten Ziel. So belastet sie das Laden der Seite nicht.
    if (gl) {
      var startEvents = ["scroll", "wheel", "pointermove", "touchstart", "keydown"];
      var startV = function (e) {
        if (vStarted) return;
        if (e && e.type === "pointermove" && !(e.movementX || e.movementY)) return; // künstliches Ereignis beim Laden
        vStarted = true;
        startEvents.forEach(function (ev) { removeEventListener(ev, startV, true); });
        Z = 1; Px = innerWidth / 2; Py = innerHeight * 0.45; venomKick();
      };
      startEvents.forEach(function (ev) { addEventListener(ev, startV, { passive: true, capture: true }); });
      if (introActive) { vStarted = true; venomKick(); }
      addEventListener("scroll", venomKick, { passive: true });
      document.addEventListener("visibilitychange", function () { if (!document.hidden) venomKick(); });
    }

  }


  /* ---------- Teilen ---------- */
  var toast = $(".toast"), toastT = 0;
  function showToast(msg) { if (!toast) return; toast.textContent = msg; toast.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove("show"); }, 2600); }
  $$("[data-share]").forEach(function (b) {
    b.addEventListener("click", function () {
      var data = { title: "EENS ONE", text: "Rap, Hip-Hop & R&B von EENS, Nado & Lara – schau dir das an:", url: "https://eensmusic.com/?utm_source=share&utm_medium=" + (navigator.share ? "native" : "link") };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      var done = function () { showToast("Link kopiert – jetzt teilen"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(data.url).then(done, function () { showToast(data.url); });
      else showToast(data.url);
    });
  });

})();
