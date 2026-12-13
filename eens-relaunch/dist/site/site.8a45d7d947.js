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
    document.addEventListener("mouseleave", function () { cur.classList.add("hidden"); venomTarget = null; venomKick(); });
    document.addEventListener("pointerover", function (e) {
      var t = e.target.closest ? e.target.closest("[data-cursor], a, button, summary, [role=tab]") : null;
      var l = t && t.getAttribute("data-cursor");
      cur.classList.toggle("label", !!l);
      cur.classList.toggle("hover", !!t && !l);
      if (l) lab.textContent = l;
    });
    }

    // Venom: flüssige, schwarz glänzende Symbionten-Masse (WebGL2-Shader, Signed Distance Fields).
    // Ranken wachsen aus dem Button, verschmelzen weich und umhüllen den Cursor.
    var cv = $(".venom"), gl = null;
    try { gl = cv.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true }); } catch (e) {}
    var venomTargets = $$(".btn, .pill, .menu-btn, .to-top, .player-tab");
    var venomTarget = null, vStrength = 0, vRaf = 0, vT = 0, vLast = 0, R = 170;
    var MAXSEG = 96, seg = new Float32Array(MAXSEG * 4), rad = new Float32Array(MAXSEG * 4), nSeg = 0, grp = 0;
    var dpr = isTouch ? 1 : Math.min(1.5, devicePixelRatio || 1), glProg, uLoc = {};
    // Touch: die Masse spannt sich vom Finger zum nächsten Klickziel (Spotify / Shop)
    var touchTargets = $$(".dock-btn, .hero-ctas .btn, .btn-lg, #player-load, .player-gate .btn, .link-row .btn");
    function venomPick() {
      if (!gl || menuOpen) return;
      var best = null, bd = Infinity;
      for (var i = 0; i < touchTargets.length; i++) {
        var el = touchTargets[i];
        if (!el.offsetParent) continue;
        var r = el.getBoundingClientRect();
        if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue;
        var d = distToRect(r, mx, my);
        if (d < bd) { bd = d; best = el; }
      }
      venomTarget = best; venomKick();
    }
    var distToRect = function (r, x, y) {
      var dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      return Math.sqrt(dx * dx + dy * dy);
    };
    function venomMove() {
      if (!gl || menuOpen) { venomTarget = null; venomKick(); return; }
      var best = null, bd = R;
      for (var i = 0; i < venomTargets.length; i++) {
        var el = venomTargets[i];
        if (!el.offsetParent && el.className.indexOf("to-top") < 0) continue;
        var r = el.getBoundingClientRect();
        if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) continue;
        var d = distToRect(r, mx, my);
        if (d < bd) { bd = d; best = el; }
      }
      venomTarget = best; venomKick();
    }
    function venomKick() { if (gl && !vRaf) { vLast = performance.now(); vRaf = requestAnimationFrame(venomDraw); } }
    if (gl) {
      var VS = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
      var FS = [
        "#version 300 es",
        "precision highp float;",
        "uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform int uN;",
        "uniform vec4 uSeg[" + MAXSEG + "];uniform vec4 uRad[" + MAXSEG + "];",
        "out vec4 o;",
        "float cap(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}",
        "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}",
        // innerhalb einer Ranke harte Vereinigung (glatt, keine Perlen), zwischen Ranken weiches Verschmelzen
        "float map(vec2 p){float d=1e5,gd=1e5,g=-1.;for(int i=0;i<" + MAXSEG + ";i++){if(i>=uN)break;if(uRad[i].z!=g){d=smin(d,gd,5.);gd=1e5;g=uRad[i].z;}gd=min(gd,cap(p,uSeg[i].xy,uSeg[i].zw,uRad[i].x,uRad[i].y));}return smin(d,gd,5.);}",
        "void main(){",
        " vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr;",
        " float d=map(p);",
        " if(d>18.){o=vec4(0.);return;}",
        " float sh=(1.-smoothstep(0.,18.,d))*.42*step(0.,d);",
        " if(d>1.){o=vec4(0.,0.,0.,sh);return;}",
        // saubere Normale aus dem Distanzfeld (keine Bildschirm-Ableitungen -> kein Rauschen)
        " float e=.35;vec2 gd=vec2(map(p+vec2(e,0.))-map(p-vec2(e,0.)),map(p+vec2(0.,e))-map(p-vec2(0.,e)))/(2.*e);",
        " float th=4.2;float x=clamp(-d,0.,th);float h=sqrt(max(th*th-(th-x)*(th-x),1e-3));",
        " vec3 N=normalize(vec3(gd*(th-x)/h,1.));",
        " vec3 V=vec3(0.,0.,1.);",
        " vec3 L1=normalize(vec3(-.5,-.65,.58));vec3 L2=normalize(vec3(.8,.35,.5));",
        " float s1=pow(max(dot(reflect(-L1,N),V),0.),90.);",
        " float s1b=pow(max(dot(reflect(-L1,N),V),0.),12.);",
        " float s2=pow(max(dot(reflect(-L2,N),V),0.),30.);",
        " float fr=pow(1.-N.z,3.);",
        // Umgebungsspiegelung: dunkles Studio mit zwei Lichtstreifen
        " float env=smoothstep(.55,.9,N.y*-.8+N.x*-.3+.5)*.10+exp(-pow((N.x*.9-N.y*.4-.35+.05*sin(uTime*.6))*7.,2.))*.12;",
        " vec3 col=vec3(.004,.005,.007);",
        " col+=env*vec3(.85,.9,1.);",
        " col+=s1b*vec3(.08,.085,.1);",
        " col+=s1*vec3(1.)*1.3;",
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
        ["uRes", "uDpr", "uTime", "uN", "uSeg", "uRad"].forEach(function (n) { uLoc[n] = gl.getUniformLocation(glProg, n); });
        gl.clearColor(0, 0, 0, 0);
      } catch (e) { gl = null; }
    }
    var sizeCanvas = function () { if (!gl) return; cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); gl.viewport(0, 0, cv.width, cv.height); };
    sizeCanvas(); addEventListener("resize", sizeCanvas);

    var bez = function (p0, p1, p2, p3, t) {
      var u = 1 - t;
      return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
              u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
    };
    function addSeg(ax, ay, bx, by, ra, rb) {
      if (nSeg >= MAXSEG) return;
      seg[nSeg * 4] = ax; seg[nSeg * 4 + 1] = ay; seg[nSeg * 4 + 2] = bx; seg[nSeg * 4 + 3] = by;
      rad[nSeg * 4] = ra; rad[nSeg * 4 + 1] = rb; rad[nSeg * 4 + 2] = grp; nSeg++;
    }
    var lastRect = null, ex = 0, ey = 0;
    function venomDraw(now) {
      var dt = Math.min(50, now - vLast) / 1000; vLast = now; vT += dt;
      var goal = venomTarget ? 1 : 0;
      vStrength += (goal - vStrength) * Math.min(1, dt * (goal ? 3.2 : 5));
      if (venomTarget) lastRect = venomTarget.getBoundingClientRect();
      gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!isTouch) cur.classList.toggle("venom-on", vStrength > 0.15);
      if ((vStrength < 0.01 && !venomTarget) || !lastRect) { vRaf = 0; return; }
      // Cursor-Position weich nachziehen (Masse hat Trägheit)
      ex += (mx - ex) * Math.min(1, dt * 14); ey += (my - ey) * Math.min(1, dt * 14);
      if (vStrength < 0.02) { ex = mx; ey = my; }
      var r = lastRect, s = vStrength, t = vT;
      var ax = Math.max(r.left + 14, Math.min(r.right - 14, ex)), ay = Math.max(r.top + 4, Math.min(r.bottom - 4, ey));
      // Andockpunkt leicht in den Button hinein
      var cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      ax += (cx - ax) * 0.08; ay += (cy - ay) * 0.25;
      var vx = ex - ax, vy = ey - ay, len = Math.sqrt(vx * vx + vy * vy) || 1, nx = -vy / len, ny = vx / len;
      nSeg = 0; grp = 0;
      // Tropfen am Button
      var TK = isTouch ? 1.7 : 1; // Touch: kräftigere Masse für kleine Displays
      addSeg(ax - nx * 16 * s, ay - ny * 16 * s, ax + nx * 16 * s, ay + ny * 16 * s, 5.5 * TK * s + 1, 5.5 * TK * s + 1);
      grp++;
      // Hülle um den Cursor: rotierender, pulsierender Ring aus Masse
      var ringR = (isTouch ? 26 : 15) + 2.5 * Math.sin(t * 3.2), arc = 5.6 * s, steps = isTouch ? 10 : 12, a0 = t * 1.6;
      var prevx = ex + Math.cos(a0) * ringR, prevy = ey + Math.sin(a0) * ringR;
      for (var k = 1; k <= steps; k++) {
        var aa = a0 + arc * k / steps, rr = ringR + 1.8 * Math.sin(t * 5 + k);
        var px = ex + Math.cos(aa) * rr, py = ey + Math.sin(aa) * rr;
        var th = (1.4 + 1.3 * Math.sin(k / steps * 3.14)) * TK * s + 0.4;
        addSeg(prevx, prevy, px, py, th, th); prevx = px; prevy = py;
      }
      // Ranken
      var NT = isTouch ? 5 : 6, ns = isTouch ? 8 : 9;
      for (var i = 0; i < NT; i++) {
        var ph = i * 6.2832 / NT;
        var spread = (i - (NT - 1) / 2) * 9;
        var p0 = [ax + nx * spread, ay + ny * spread];
        var orbit = t * 1.35 + ph, rr2 = ringR + 1;
        var end = [ex + Math.cos(orbit) * rr2, ey + Math.sin(orbit) * rr2];
        var fan = (i - (NT - 1) / 2) * (10 + len * 0.16);
        var w1 = fan + Math.sin(t * 1.7 + ph * 1.7) * (12 + len * 0.08), w2 = Math.cos(t * 1.5 + ph) * 22;
        var p1 = [p0[0] + vx * 0.38 + nx * w1, p0[1] + vy * 0.38 + ny * w1];
        var p2 = [ex + Math.cos(orbit - 2.1) * (rr2 + 30) + nx * w2 * 0.5, ey + Math.sin(orbit - 2.1) * (rr2 + 30) + ny * w2 * 0.5];
        var reach = Math.max(0, Math.min(1, s * 1.25 - i * 0.04));
        if (reach <= 0) continue;
        grp++;
        var q = p0;
        for (k = 1; k <= ns; k++) {
          var tt = reach * k / ns;
          var pt = bez(p0, p1, p2, end, tt);
          // lebendige Welle quer zur Ranke, an den Enden gedämpft
          var wv = Math.sin(tt * 9.4 - t * 3.2 + ph) * 5.5 * s * Math.sin(Math.min(1, tt) * 3.1416);
          pt = [pt[0] + nx * wv, pt[1] + ny * wv];
          var ra = Math.pow(1 - (k - 1) / ns, 1.5) * 5.6 * TK * s + 0.8 * TK, rb = Math.pow(1 - k / ns, 1.5) * 5.6 * TK * s + 0.8 * TK;
          addSeg(q[0], q[1], pt[0], pt[1], ra, rb); q = pt;
        }
        grp++;
        // Tropfen, der die Ranke entlang fließt
        var ft = ((t * 0.55 + i / NT) % 1) * reach;
        var fp = bez(p0, p1, p2, end, ft);
        var fr = Math.pow(1 - ft, 1.5) * 5.6 * TK * s + 0.8 * TK;
        addSeg(fp[0], fp[1], fp[0], fp[1], fr + 1.3, fr + 1.3);
      }
      // Zeichenbereich begrenzen (Scissor) – nur rund um Button und Cursor rechnen
      var minx = Math.min(r.left, ex) - 90, maxx = Math.max(r.right, ex) + 90, miny = Math.min(r.top, ey) - 90, maxy = Math.max(r.bottom, ey) + 90;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.max(0, Math.floor(minx * dpr)), Math.max(0, Math.floor((innerHeight - maxy) * dpr)), Math.ceil((maxx - minx) * dpr), Math.ceil((maxy - miny) * dpr));
      gl.uniform2f(uLoc.uRes, cv.width, cv.height); gl.uniform1f(uLoc.uDpr, dpr); gl.uniform1f(uLoc.uTime, t);
      gl.uniform1i(uLoc.uN, nSeg); gl.uniform4fv(uLoc.uSeg, seg); gl.uniform4fv(uLoc.uRad, rad);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      vRaf = requestAnimationFrame(venomDraw);
    }
    if (!isTouch) addEventListener("scroll", function () { if (venomTarget) { venomMove(); } }, { passive: true });
    if (isTouch && gl) {
      // Antippen/Festhalten: Masse erscheint am Finger und greift zum nächsten Button.
      // Wischen (Scrollen): sofort zurückziehen, damit nichts ruckelt.
      var tStart = null, holdTimer = 0;
      var retract = function () { tStart = null; clearTimeout(holdTimer); venomTarget = null; venomKick(); };
      addEventListener("touchstart", function (e) {
        if (menuOpen || e.touches.length > 1) return;
        var tc = e.touches[0]; mx = tc.clientX; my = tc.clientY; tStart = [mx, my];
        clearTimeout(holdTimer); venomPick();
      }, { passive: true });
      addEventListener("touchmove", function (e) {
        if (!tStart) return;
        var tc = e.touches[0]; mx = tc.clientX; my = tc.clientY;
        if (Math.abs(mx - tStart[0]) + Math.abs(my - tStart[1]) > 14) retract();
      }, { passive: true });
      addEventListener("touchend", function () {
        if (!tStart) return;
        tStart = null; clearTimeout(holdTimer);
        holdTimer = setTimeout(function () { venomTarget = null; venomKick(); }, 900);
      }, { passive: true });
      addEventListener("touchcancel", retract, { passive: true });
      addEventListener("scroll", function () { if (venomTarget && !tStart) retract(); }, { passive: true });
    }
  }

})();
