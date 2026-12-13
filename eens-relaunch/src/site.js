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

  /* ---------- Eigener Cursor + Venom-Ranken (nur Maus am Desktop) ---------- */
  if (fxMouse) {
    doc.classList.add("fx-cursor");
    var cur = $(".cur"), dot = $(".cur-dot"), ring = $(".cur-ring"), lab = $(".cur-label");
    var mx = -100, my = -100, rx = -100, ry = -100, cRaf = 0;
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

    // Venom: schwarz glänzende Ranken wachsen aus dem Button und umschlingen den Cursor
    var cv = $(".venom"), ctx = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
    var venomTargets = $$(".btn, .pill, .menu-btn, .to-top, .player-tab");
    var venomTarget = null, vStrength = 0, vRaf = 0, vT = 0, vLast = 0, R = 170;
    var sizeCanvas = function () { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    sizeCanvas(); addEventListener("resize", sizeCanvas);
    var distToRect = function (r, x, y) {
      var dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      return Math.sqrt(dx * dx + dy * dy);
    };
    function venomMove() {
      if (menuOpen) { venomTarget = null; venomKick(); return; }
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
    function venomKick() { if (!vRaf) { vLast = performance.now(); vRaf = requestAnimationFrame(venomDraw); } }
    var bez = function (p0, p1, p2, p3, t) {
      var u = 1 - t;
      return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
              u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
    };
    var lastRect = null;
    function venomDraw(now) {
      var dt = Math.min(50, now - vLast) / 1000; vLast = now; vT += dt;
      var goal = venomTarget ? 1 : 0;
      vStrength += (goal - vStrength) * Math.min(1, dt * (goal ? 5 : 7));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (venomTarget) lastRect = venomTarget.getBoundingClientRect();
      if (vStrength < 0.01 && !venomTarget) { vRaf = 0; return; }
      if (!lastRect) { vRaf = requestAnimationFrame(venomDraw); return; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var r = lastRect, s = vStrength;
      // nächster Randpunkt des Buttons zum Cursor
      var ax = Math.max(r.left + 10, Math.min(r.right - 10, mx)), ay = Math.max(r.top + 6, Math.min(r.bottom - 6, my));
      var vx = mx - ax, vy = my - ay, len = Math.sqrt(vx * vx + vy * vy) || 1, nx = -vy / len, ny = vx / len;
      var N = 5;
      for (var i = 0; i < N; i++) {
        var ph = i * 2 * Math.PI / N;
        var spread = (i - (N - 1) / 2) * 7;
        var p0 = [ax + nx * spread, ay + ny * spread];
        var orbit = vT * 1.9 + ph, rad = 20 + 7 * Math.sin(vT * 2.7 + ph);
        var end = [mx + Math.cos(orbit) * rad, my + Math.sin(orbit) * rad];
        var wob1 = Math.sin(vT * 2.3 + ph * 1.7) * (30 + len * 0.15), wob2 = Math.cos(vT * 1.9 + ph) * 34;
        var p1 = [p0[0] + vx * 0.35 + nx * wob1, p0[1] + vy * 0.35 + ny * wob1];
        var p2 = [mx + Math.cos(orbit - 1.9) * (rad + 34) + nx * wob2 * 0.5, my + Math.sin(orbit - 1.9) * (rad + 34) + ny * wob2 * 0.5];
        var reach = Math.min(1, s * 1.15 - i * 0.03);
        if (reach <= 0) continue;
        // Ranke als durchgehende, spitz zulaufende Form (Venom-Look)
        var steps = 30, pts = [], L = [], Rr = [];
        for (var k = 0; k <= steps; k++) pts.push(bez(p0, p1, p2, end, (k / steps) * reach));
        for (k = 0; k <= steps; k++) {
          var q0 = pts[Math.max(0, k - 1)], q1 = pts[Math.min(steps, k + 1)];
          var tx = q1[0] - q0[0], ty = q1[1] - q0[1], tl = Math.sqrt(tx * tx + ty * ty) || 1;
          var w = (Math.pow(1 - k / steps, 0.75) * 6 * s + 0.7) * (1 + 0.12 * Math.sin(vT * 6 + k * 0.7 + ph));
          L.push([pts[k][0] - ty / tl * w, pts[k][1] + tx / tl * w]);
          Rr.push([pts[k][0] + ty / tl * w, pts[k][1] - tx / tl * w]);
        }
        ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
        for (k = 1; k <= steps; k++) ctx.lineTo(L[k][0], L[k][1]);
        for (k = steps; k >= 0; k--) ctx.lineTo(Rr[k][0], Rr[k][1]);
        ctx.closePath();
        ctx.fillStyle = "#040506"; ctx.fill();
        ctx.strokeStyle = "rgba(200,210,228," + (0.55 * s).toFixed(3) + ")"; ctx.lineWidth = 1.1; ctx.lineJoin = "round"; ctx.stroke();
        // Glanzkante entlang einer Seite
        ctx.beginPath(); ctx.moveTo(L[1][0], L[1][1]);
        for (k = 2; k < steps * 0.7; k++) ctx.lineTo((L[k][0] * 2 + pts[k][0]) / 3, (L[k][1] * 2 + pts[k][1]) / 3);
        ctx.strokeStyle = "rgba(255,255,255," + (0.28 * s).toFixed(3) + ")"; ctx.lineWidth = 1; ctx.stroke();
      }
      // Wurzel am Button (Tropfen)
      ctx.fillStyle = "#050607"; ctx.strokeStyle = "rgba(214,222,236," + (0.55 * s).toFixed(3) + ")"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(ax, ay, 12 * s + 2, 0, 6.283); ctx.fill(); ctx.stroke();
      // Ring um den Cursor: die Spitzen schließen sich zu einer Schlinge
      ctx.strokeStyle = "rgba(5,6,7," + (0.9 * s).toFixed(3) + ")"; ctx.lineWidth = 2.5 * s;
      ctx.beginPath(); ctx.arc(mx, my, 20 + 3 * Math.sin(vT * 4), vT * 2, vT * 2 + 4.6 * s); ctx.stroke();
      ctx.strokeStyle = "rgba(214,222,236," + (0.45 * s).toFixed(3) + ")"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(mx, my, 23 + 3 * Math.sin(vT * 4), vT * 2, vT * 2 + 4.6 * s); ctx.stroke();
      vRaf = requestAnimationFrame(venomDraw);
    }
    addEventListener("scroll", function () { if (venomTarget) { venomMove(); } }, { passive: true });
  }

})();
