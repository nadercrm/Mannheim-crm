# Übergabe: Relaunch eensmusic.com (EENS ONE) – Stand 13.12.2026 (mit Intro)

Dieses Dokument enthält alles, was ein anderer Assistent (z. B. ChatGPT) braucht, um an der Website
weiterzuarbeiten: Ziel, Regeln, Architektur, Cloudflare-Setup, Deploy-Ablauf, Entscheidungen, bekannte
Fallstricke, offene Punkte – und **am Ende jede Code-Datei vollständig**.

---

## 1. Projekt in einem Satz

eensmusic.com ist die Website von **EENS ONE**, einem unabhängigen Label für **Deutschrap, Hip-Hop und R&B**
mit drei **KI-generierten, fiktiven Acts**: **EENS** (maskiertes Duo, Mann und Frau – beide KI), **Nado** (Rapper)
und **Lara** (Sängerin). Die Seite ist ein dunkler, cineastischer One-Pager mit Videos und vielen Effekten.

**Hauptziele (in dieser Reihenfolge):**
1. Klicks auf **Spotify** (EENS: https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy, Nado: https://open.spotify.com/artist/6rwqTrNLO4Mo8DHc6JGeNd)
2. **Teilen** der Website (WhatsApp, Instagram usw.)
3. Shop ist **Nebensache** (https://shop.eensmusic.com, Fourthwall) – bleibt erreichbar, wird aber nicht beworben.

---

## 2. Regeln & Vorgaben des Auftraggebers (unbedingt einhalten)

**Design**
- Farbwelt: Schwarz, Chrom-Silber, Weiß. Farbe kommt aus den Videos und aus Leuchtakzenten pro Artist:
  EENS = Eisblau `#5f9dff`, Nado = Crimson `#ff2a55`, Lara = Violett `#a46bff`.
- **Logo:** weit gesperrtes Serifen-„E E N S“ über drei silbernen Balken (Mitte länger). **Niemals Gold im Logo.**
  Datei: `eens-silver-original-20261104.png` (liegt im KV des alten Workers, siehe unten; daraus `logo-1200.webp`/`logo-480.webp`).
- Texte: **nüchtern, direkt, nicht kitschig** (der Auftraggeber fand frühere Texte wie „Die Nacht hat eine Handschrift“ zu kitschig).
- Sprache: Deutsch.
- „Alles muss hochwertig aussehen“ – billig wirkende Effekte wurden abgelehnt.

**Recht / DSGVO / KI (nicht kaputt machen)**
- Schriften **selbst gehostet** (`/fonts/…`, Bodoni Moda + Jost), keine Google Fonts per CDN.
- **Spotify-Player nur per Zwei-Klick** (iFrame erst nach Klick auf „Player laden“).
- **Impressum** (`/impressum.html`), **Datenschutz** (`/datenschutz.html`) und **KI-Transparenz** (Dialog `#transparenz`) müssen erreichbar bleiben.
- **KI-Kennzeichnung (EU AI Act Art. 50):** Überall klar: EENS, Nado und Lara sind KI-generiert und **keine echten Menschen**
  (auch das Duo EENS). Musik, Stimmen, Bilder, Videos = generative KI; Konzepte, Texte, kreative Leitung = Menschen.
- **Keine Tracker, keine externen Skripte** ohne Rückfrage. CSP erlaubt nur `'self'` (+ Spotify-iFrame).

**Qualität**
- Lighthouse Mobile Performance **≥ 85** (aktuell 97–100), Barrierefreiheit 100, **kein Layout-Springen** (CLS 0).
- Spotify- und Teilen-Button auf dem Handy **ohne Scrollen sichtbar**.
- Videos: stumm, Autoplay, Loop, WebM + MP4, Poster. Hero-Video auf dem Handy **nur als Standbild**.
- Auf Wunsch des Auftraggebers laufen Videos/Effekte **auch bei „Bewegung reduzieren“** (Windows/Edge). Kein Schalter.

---

## 3. Inhalte / Fakten (nichts erfinden!)

- Genres: Deutschrap, Hip-Hop, R&B. Annahme ohne Bestätigung: EENS = alle drei, Nado = Deutschrap + Hip-Hop.
- Lara hat **kein eigenes Spotify-Profil**; ihr Link führt zum EENS-Profil.
- Weitere Links: Apple Music EENS https://music.apple.com/de/artist/eens/1832702690, YouTube Music https://music.youtube.com/@eens_official,
  Instagram https://www.instagram.com/eens_official/, TikTok https://www.tiktok.com/@eens.official, Kontakt contact@eensmusic.com
- Release mit Cover auf der Seite: „Ein Platz bleibt frei“ (EENS).
- Titel im Laufband (aus Dateinamen im Google Drive übernommen): La Familia, All In, Trade It All, Immer Leiser.
  Clips ohne bekannten Titel heißen nur „EENS ONE“ (Wunsch des Auftraggebers).
- Shop-Produkte (nur Namen): Hoodie, Cap, Bandana.

---

## 4. Architektur (wie die Seite ausgeliefert wird)

**Wichtig:** eensmusic.com läuft **nicht** über Cloudflare Pages, sondern über **Cloudflare Workers**.

```
Browser ──> eensmusic.com (Custom Domain) ──> Worker "eens-relaunch"  (NEU, live seit 18.11.2026)
                                               │
                                               ├─ "/" und "/c/<kanal>/<slug>"  → HTML aus KV  MEDIA: site/index.html
                                               ├─ "/assets/site.<version>.css|js" → KV MEDIA: site/site.<version>.css|js (immutable)
                                               ├─ "/media/<datei>"           → KV MEDIA: media/<datei> (mit HTTP-Range für Videos)
                                               └─ alles andere               → Service-Binding LEGACY → Worker "eens-next"
                                                                                (Impressum, Datenschutz, /fonts/*, /api/inner-circle,
                                                                                 /sitemap.xml, /robots.txt, alte Assets …)
```

| Was | Wert |
|---|---|
| Cloudflare Account-ID | `59b0f11f78fbda0c3d4e25f49259cb38` |
| Zone eensmusic.com (Zone-ID) | `b6ded8a9319f499e279f19ba356546b9` |
| Live-Worker | `eens-relaunch` (Bindings: `MEDIA` = KV, `LEGACY` = Service `eens-next`) |
| Vorschau-Worker | `eens-relaunch-preview` → https://eens-relaunch-preview.nader-pahlavikhah.workers.dev (Bindings: `MEDIA`, `LEGACY`, `PREVIEW="1"` → noindex) |
| KV-Namespace für die neue Seite | `eens-next-video-assets` = `67e6ef224c17455d8bf3bd32ef1eb90f` (Vorschau **und** Live lesen denselben!) |
| Alter Live-Worker (Rückfall) | `eens-next` (unverändert; liest KV `EENS_SITE_V24` = `ce53ed8ecc4247f9b32f35bde645829b`, `EENS_INNER_CIRCLE` = `c85b8646e6db448e94470d14e197cf0f`, Service `eens`) |
| Rückfall | In Cloudflare → Workers → Domains `eensmusic.com` wieder auf `eens-next` stellen |
| Andere Subdomains (nicht anfassen) | finance.eensmusic.com → eens-finance-cockpit, tiktok.eensmusic.com → eens-tiktok |
| GitHub | Repo `nadercrm/Mannheim-crm`, Branch `claude/website-background-videos-ck3kqp`, Ordner `eens-relaunch/` |

**R2 / Stream** sind im Cloudflare-Konto **nicht aktiviert**. Videos liegen deshalb im KV (max. 25 MiB pro Wert, alle Dateien < 2 MB).

---

## 5. Ordner & Build

```
eens-relaunch/
├─ src/index.html        Seite (Platzhalter __V__ = Version, __SHOP__ = Shop-URL)
├─ src/site.css          Alle Styles
├─ src/site.js           Alle Effekte/Logik (ein IIFE, kein Framework)
├─ worker/worker.js      Cloudflare-Worker (für live und Vorschau identisch)
├─ scripts/build-media.sh  Videos/Poster rendern (ffmpeg) → dist/media
├─ scripts/build-images.py Bilder/WebP/OG-Bild (Pillow) → dist/media
├─ scripts/build-site.sh   setzt Version + Shop-URL ein → dist/site/index.html, site.<V>.css, site.<V>.js
└─ dist/                 Build-Ergebnis (wird hochgeladen)
```

- `./scripts/build-site.sh` erzeugt `dist/site/index.html` + `site.<hash>.css` + `site.<hash>.js`.
  Der Hash (10 Zeichen) kommt aus den Quelldateien → **jede Änderung = neue Dateinamen** (Cache-sicher).
- `./scripts/build-media.sh <quellordner>` braucht die Originalvideos (siehe Abschnitt 9).

---

## 6. Deploy-Ablauf (so wurde bisher deployt)

Es gibt **kein wrangler-Projekt**. Deploy lief über die Cloudflare-API (MCP) + einen Upload-Endpunkt im Vorschau-Worker:

1. **Bauen:** `./scripts/build-site.sh` (und ggf. `build-media.sh`).
2. **Upload freischalten:** Dem Worker `eens-relaunch-preview` ein Secret `UPLOAD_TOKEN` setzen
   (API: `PUT /accounts/{acc}/workers/scripts/eens-relaunch-preview/secrets` mit `{name:"UPLOAD_TOKEN",text:"<zufällig>",type:"secret_text"}`).
3. **Dateien hochladen** (schreibt in den gemeinsamen KV → **sofort live**!):
   ```bash
   H=https://eens-relaunch-preview.nader-pahlavikhah.workers.dev/__upload
   for f in dist/site/site.*.js dist/site/site.*.css dist/site/index.html; do
     curl -X PUT --data-binary @$f -H "x-upload-token: $TOK" $H/site/$(basename $f)
   done
   # Medien: $H/media/<datei>
   ```
   Reihenfolge: **erst CSS/JS, dann index.html** (sonst verweist HTML kurz auf nicht vorhandene Dateien).
   Nach dem Setzen eines Secrets kann der erste Upload ein paar Sekunden mit 403 scheitern → wiederholen.
4. **Upload wieder sperren:** Secret löschen (`DELETE …/secrets/UPLOAD_TOKEN`). Ohne Secret antwortet `/__upload` mit 403.
5. **Prüfen:** `curl -s https://eensmusic.com/ | grep site.<hash>` (KV-Cache: bis ~60 s für HTML), Lighthouse Mobil.

Alternative für die Zukunft: ein Cloudflare-API-Token (Workers Scripts + Workers KV Storage: Edit) und
`wrangler kv key put --namespace-id 67e6ef224c17455d8bf3bd32ef1eb90f site/index.html --path dist/site/index.html` usw.

**Worker-Code ändern:** Skript per API `PUT /accounts/{acc}/workers/scripts/<name>` (multipart, `main_module: "worker.js"`,
`compatibility_date: "2026-08-01"`). **Achtung:** Bindings immer explizit mitsenden (`MEDIA` KV, `LEGACY` Service `eens-next`,
bei Vorschau zusätzlich `PREVIEW` plain_text „1“) – einmal sind beim Update die Bindings verloren gegangen.

---

## 7. Seitenaufbau (Sektionen in `index.html`)

1. **Topbar:** Logo, Navigation (Musik, Videos, Artists, Shop), Spotify-Pill, **Menü-Button** (öffnet Mega-Menü).
2. **Hero:** Video „La Familia“ (Yacht mit EENS-Flagge; Desktop: Video, Handy: Standbild), Titel „Rap, Hip-Hop & R&B von EENS, Nado & Lara.“,
   Buttons **„Auf Spotify hören“** + **„Seite teilen“**.
3. **Laufband** (zwei Zeilen, Titel/Artists).
4. **Musik:** Cover „Ein Platz bleibt frei“ (Aura, Vinyl, Holo-Schimmer) + Spotify-Zwei-Klick-Player (Tabs EENS/Nado) + Plattform-Links.
5. **Videos (Reel):** 7 Clips (horizontal, Desktop „gepinnt“ beim Scrollen), Button „Songs auf Spotify“.
6. **Leuchttext:** KI-Hinweis Wort für Wort.
7. **Artists:** EENS / Nado / Lara (Hover-Video am Desktop, Video im Sichtfeld am Handy).
8. **Shop:** Hoodie-Video im rotierenden Chrom-Rahmen, Produktliste, „Zum Shop“.
9. **Social:** Villa-Video im Hintergrund, Instagram, TikTok, **Seite teilen**.
10. **FAQ**, **Über EENS ONE** (+ Spotify & Teilen), **Footer** (Impressum, Datenschutz, KI-Transparenz, Kontakt, Teilen, KI-Hinweis).
11. **Handy-Leiste** unten: **Spotify** + **Teilen**. „Nach oben“-Button. Toast „Link kopiert“.

---

## 8. Effekte (in `site.js`) – was es gibt und wo

| Effekt | Gerät | Hinweise |
|---|---|---|
| **Intro** | alle | Einmal pro Besuch (`sessionStorage` „eens-intro“): zwei Scheinwerfer (Urus-Anmutung, nur Licht: Y-Tagfahrlicht, Projektoren, Lichtstreifen – reines SVG/CSS) flackern auf, scharfes Logo `logo-2000.webp` in der Mitte, Venom kreist mit Schweif immer schneller darum (`drawIntro`), nach 2,9 s Übergang auf die Seite, Venom springt (Z = 1) zum ersten Spotify-Button. Tippen/Klicken/Scrollrad/Taste überspringt. CSS-Sicherheitsnetz blendet das Intro auch ohne JS nach 2,8 s aus. Keine Blur-/Glanz-Animationen im Intro (kosteten Performance). Venom rendert im Intro mit voller Pixeldichte (max. 2), danach wieder reduziert. |
| **Venom-Wesen** (WebGL2-Shader, Signed Distance Fields) | Desktop + Handy | Dauerhafte, schwarz glänzende Masse. Startet erst bei der **ersten echten Interaktion** (Scroll/Wheel/Mausbewegung/Touch/Taste). Schnellt beim Scrollen in 3D nach vorn (Variable `Z`), kriecht zum wichtigsten **Spotify-/Teilen-Ziel** im Bild (`guideTargets`), umschlingt es (`.venom-held` leuchtet). Maus nah an Button → Ranken umschlingen den Mauszeiger. Finger halten → greift vom nächsten Button zum Finger. Auf Geräten ohne GPU (SwiftShader/llvmpipe/Software) **aus**; `?venom=force` erzwingt (nur für Tests). |
| Magnetische Buttons | Desktop | Klasse `.magnetic` |
| Lichtschein folgt Maus, Hero-Spotlight | Desktop | `.cursor-glow`, `.hero-spot` |
| Eigener Cursor | Desktop (Maus) | `.cur`, Labels via `data-cursor="Hören"` / `"Video"` |
| Kippende Karten + Holo-Schimmer | Desktop | `[data-tilt]` |
| Wort-Reveal / Reveal beim Scrollen | alle | `[data-split]`, `.reveal` |
| Laufband | Desktop: JS (Scroll-Tempo), Handy: CSS-Animation | `[data-marquee]` |
| Parallax, Hero-Zoom | nur Desktop | `[data-parallax]`, `--hp` |
| Reel gepinnt (horizontal) | Desktop | `.reel.is-pinned` |
| Mega-Menü mit Bildern | alle (Bilder nur Desktop) | Bilder laden erst beim Öffnen (`data-src`) |
| Smooth Scrolling | Desktop (Maus/Trackpad) | Wheel-Lerp; Anker-Links gleiten |
| Milchglas-Topbar | nur Desktop | `backdrop-filter` |
| Nach-oben-Button | alle | `.to-top` |
| Teilen | alle | `[data-share]`: Handy = natives Teilen-Menü, Desktop = Link kopieren + Toast; URL mit `utm_source=share` |
| Videos | alle | max. **3** gleichzeitig (Handy **1**), Pause außerhalb des Sichtfelds; Hero-Video nur Desktop; nicht im Datensparmodus |
| Leichter Modus Handy | Handy/Touch | Keine Aurora, kein Grain, kein Parallax, keine Blur-Flächen (Performance!) |

---

## 9. Medien & Quellen

Alle Medien liegen im KV unter `media/<datei>`; Quellen im Google Drive des Auftraggebers.
Videos: Kino-Grading in Farbe (`COLOR`-Filter in `build-media.sh`), eingebrannte Logos (goldenes „EENS“, Kling-Wasserzeichen) weggeschnitten.

| Datei(en) | Quelle (Drive) | Inhalt |
|---|---|---|
| hero-lafamilia.webm/.mp4 (0,9/1,6 MB), hero-poster(.webp, -mobile) | EENS_La_Familia_60s_WEB.mp4 (ID 1nHXsZpput2woj_7OWdEW6DLrZSRyHd_i), Sek. 4,2–16,9 | Yacht, Helikopter, EENS-Flagge |
| reel-familia, reel-hoodie | dieselbe Datei (13,6–19,2 s bzw. 27,6–31,2 s) | Flagge/Crew, Hoodie „EENS La Familia“ |
| reel-trade | EENS_Trade_It_All_Weblogo.mp4 (ID 1Fv5H1D7j0S0POiPIgzgCGxPItQt2YkGf), 13,0–17,6 s | Regen auf Lack, Nado nachts |
| reel-club, reel-skyline | NADO_ALL_IN_40S_V12_CAR_OPEN_EENS_FINAL.mp4 (ID 1JFOxncpPwfz1j35QjtpRdDpCVE77tlM1) | Club rot/gelb, Neon-Tür; Skyline |
| reel-lara | 2026-11-08_bf565c_LARA_Immer_Leiser_LIPSYNC_SAFE_MOBIL_FINAL.mp4 (ID 17yxWonKoAhzy5dDqA4i_Z3YgA0gg5_JQ) | Skyline-Rücken, Flügel |
| reel-villa | Kling 19922.mp4 (ID 19wIhImJeF6QIS3zB7x0zKH65J2TJHecr) | Nado + Begleitung, Villa nachts |
| reel-mask | Kling 19943.mov (ID 1bg-kkIOxinLFjm9WV5xrsHSze_Q9aYxW), Zeitlupe | maskiertes Gesicht |
| logo-*.webp, cover, artist-*, inner.webp | https://eensmusic.com/maison-20261029/ (KV des alten Workers, Prefix `maison:20261029:asset:`) | Logo, Cover, Portraits |
| og-eens.jpg (1200×630) | aus hero-poster + Logo | Vorschaubild für WhatsApp & Co. |

Download-Trick (Drive-Dateien sind privat): Kopie anlegen → Kopie „Jeder mit dem Link“ → `https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t` → Kopie in den Papierkorb. Originale nie freigeben.

---

## 10. Bekannte Fallstricke (aus der Arbeit gelernt)

- **CSP** `style-src 'self'`: keine `style="…"`-Attribute im HTML (werden blockiert). Per JS `el.style.x = …` ist ok.
- **Cloudflare fügt ein Inline-Skript ein** (Bot-Erkennung `/cdn-cgi/challenge-platform/…`). Die CSP blockiert es → Konsolenfehler,
  Lighthouse Best Practices 93. Abschalten nur in Cloudflare → Security → Bots (nicht ohne Rückfrage).
- `robots.txt` kommt vom alten Worker und enthält `Content-Signal` → Lighthouse SEO 92. Nicht ohne Rückfrage ändern.
- **Variablen-Kollision:** Im großen IIFE in `site.js` heißen Dinge global gleich – z. B. war `prog` doppelt (Fortschrittslinie vs. WebGL-Programm) → Fehler bei jedem Scroll. WebGL-Programm heißt jetzt `glProg`.
- **Handy-Ruckeln:** CSS-Variablen pro Scroll-Frame auf `:root` setzen = ganze Seite neu berechnen → vermeiden.
  Keine `backdrop-filter`/`mix-blend-mode`/Blur über laufenden Videos auf dem Handy.
- **Überbreite (schwarzer Balken rechts am Handy):** Elemente dürfen nicht über den Rand ragen; `html, body { overflow-x: clip }`.
- **Venom und Lighthouse:** Lighthouse läuft ohne GPU → Venom ist dort aus. Startet Venom beim Laden, fällt die Performance auf ~70. Deshalb Start nur bei echter Interaktion (Chromium sendet beim Laden ein künstliches `pointermove` mit movementX/Y = 0 → wird ignoriert).
- **KV-Cache:** `cacheTtl` 60 s (HTML) bzw. 300 s (Dateien). Deshalb versionierte Dateinamen für CSS/JS. Medien-Dateinamen sind nicht versioniert (bei Austausch eines Videos neuen Namen wählen, sonst halten Browser die alte Datei ein Jahr).
- Kein `prefers-reduced-motion` mehr – Wunsch des Auftraggebers.
- **Venom-Flackern auf Handys:** Zeichenfläche nie leeren, wenn ein Bild übersprungen wird (Leeren erst in `flush()` direkt vor dem Zeichnen).
- **Venom-Versatz auf Handys:** Canvas-Größe per JS exakt auf `innerWidth`/`innerHeight` setzen, nicht `100vh` (Adressleiste!).
- **Touch:** Venom reagiert nicht auf normales Scrollen; erst Finger ~0,45 s still halten → Griff. Ziele wechseln mit Hysterese (`stableGuide`).

---

## 11. Offene Punkte

1. **Shop-DNS fehlt:** `shop.eensmusic.com` hat keinen DNS-Eintrag in Cloudflare → Shop-Links führen ins Leere.
   Lösung: In Fourthwall Settings → Domain → Connect domain `shop.eensmusic.com`, den angezeigten CNAME in Cloudflare
   als **DNS only (graue Wolke)** anlegen. Der Auftraggeber muss die Werte aus Fourthwall liefern.
2. **R2** aktivieren und Videos dorthin umziehen (optional).
3. Weitere Handy-Ideen (noch nicht gebaut): Filmstrecke mit Snap + aktiver Clip größer, Gedrückt-Effekt, Bewegungssensor-Tilt, Artist-Karten als Wisch-Stapel, Vibration (nur Android).
4. Venom-Feintuning nach echtem Gerätetest (Dicke, Tempo, Zielwahl).
5. Upload-Endpunkt ist aktuell **gesperrt** (Secret gelöscht) – für Deploys wieder setzen (Abschnitt 6).

---

## 12. Lighthouse (letzter Stand, live, Mobil)

Performance 99, Barrierefreiheit 100, CLS 0, LCP ~1,9 s. (Best Practices 93 und SEO 92 nur wegen Cloudflare-Bot-Skript bzw. alter robots.txt.)

---

## 13. Vollständiger Quellcode

Unten folgt **jede Datei vollständig** (Stand Commit siehe Kopfzeile jeder Datei).

Commit: `79eaa55` · Branch: `claude/website-background-videos-ck3kqp`

Inhalt dieses Abschnitts:
- `eens-relaunch/src/index.html` (371 Zeilen)
- `eens-relaunch/src/site.css` (455 Zeilen)
- `eens-relaunch/src/site.js` (864 Zeilen)
- `eens-relaunch/worker/worker.js` (112 Zeilen)
- `eens-relaunch/scripts/build-site.sh` (11 Zeilen)
- `eens-relaunch/scripts/build-media.sh` (66 Zeilen)
- `eens-relaunch/scripts/build-images.py` (42 Zeilen)
- `eens-relaunch/scripts/build-handoff.py` (46 Zeilen)
- `eens-relaunch/README.md` (30 Zeilen)

### `eens-relaunch/src/index.html`

````html
<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>EENS ONE | Deutschrap, Hip-Hop &amp; R&amp;B: EENS, Nado &amp; Lara</title>
<meta name="description" content="EENS ONE ist ein unabhängiges Label für Deutschrap, Hip-Hop und R&amp;B mit den KI-generierten Acts EENS, Nado und Lara. Musik auf Spotify, Videos und Merch im offiziellen Shop.">
<meta name="theme-color" content="#060708">
<meta name="color-scheme" content="dark">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="https://eensmusic.com/">
<meta property="og:locale" content="de_DE">
<meta property="og:type" content="website">
<meta property="og:site_name" content="EENS ONE">
<meta property="og:title" content="EENS ONE · Deutschrap, Hip-Hop &amp; R&amp;B von EENS, Nado &amp; Lara">
<meta property="og:description" content="Unabhängiges Label für Deutschrap, Hip-Hop und R&amp;B mit drei KI-generierten Acts. Jetzt auf Spotify reinhören.">
<meta property="og:url" content="https://eensmusic.com/">
<meta property="og:image" content="https://eensmusic.com/media/og-eens.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:image" content="https://eensmusic.com/media/og-eens.jpg">
<meta property="og:image:alt" content="EENS-Logo und EENS-Flagge über einer Yacht – KI-generierte Szene aus dem Video La Familia">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/webp" href="/media/logo-480.webp">
<link rel="preload" href="/fonts/bodoni-moda-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/jost-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" as="image" href="/media/hero-poster-mobile.webp" media="(max-width: 899px)" fetchpriority="high">
<link rel="preload" as="image" href="/media/hero-poster.webp" media="(min-width: 900px)" fetchpriority="high">
<link rel="stylesheet" href="/assets/site.css?v=__V__">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://eensmusic.com/#organization","name":"EENS ONE","url":"https://eensmusic.com/","email":"contact@eensmusic.com","sameAs":["https://www.instagram.com/eens_official/","https://www.tiktok.com/@eens.official"],"description":"Unabhängiges Musiklabel für Deutschrap, Hip-Hop und R&B."},{"@type":"WebSite","@id":"https://eensmusic.com/#website","url":"https://eensmusic.com/","name":"EENS ONE","inLanguage":"de","publisher":{"@id":"https://eensmusic.com/#organization"}},{"@type":"MusicGroup","@id":"https://eensmusic.com/#eens","name":"EENS","genre":["Deutschrap","Hip-Hop","R&B"],"description":"EENS ist ein KI-generiertes, maskiertes Rap-Duo von EENS ONE.","sameAs":["https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy","https://music.apple.com/de/artist/eens/1832702690","https://music.youtube.com/@eens_official","https://www.instagram.com/eens_official/","https://www.tiktok.com/@eens.official"]},{"@type":"MusicGroup","@id":"https://eensmusic.com/#nado","name":"Nado","genre":["Deutschrap","Hip-Hop"],"description":"Nado ist ein KI-generierter, fiktiver Rapper von EENS ONE.","sameAs":["https://open.spotify.com/artist/6rwqTrNLO4Mo8DHc6JGeNd"]}]}</script>
</head>
<body>
<div class="intro" aria-hidden="true">
  <div class="intro-lights">
    <div class="hl hl-l"><span class="hl-bloom"></span><span class="hl-streak"></span><svg class="hl-svg" viewBox="0 0 220 90" aria-hidden="true"><defs><filter id="hlg" x="-40%" y="-120%" width="180%" height="340%"><feGaussianBlur stdDeviation="1.6" result="b1"/><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b2"/><feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge></filter><radialGradient id="hlp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#e8f0ff"/><stop offset=".7" stop-color="#7f9fe0" stop-opacity=".5"/><stop offset="1" stop-color="#3a4f90" stop-opacity="0"/></radialGradient><linearGradient id="hll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2233" stop-opacity=".55"/><stop offset="1" stop-color="#05070c" stop-opacity=".15"/></linearGradient></defs><path class="hl-lens" d="M14 34 L64 16 L206 20 L212 50 L170 72 L22 66 Z" fill="url(#hll)"/><g filter="url(#hlg)"><path class="hl-drl" d="M40 58 L118 54 L190 30 M118 54 L194 62"/><circle cx="78" cy="40" r="9" fill="url(#hlp)"/><circle cx="112" cy="38" r="8" fill="url(#hlp)"/></g></svg></div>
    <div class="hl hl-r"><span class="hl-bloom"></span><span class="hl-streak"></span><svg class="hl-svg" viewBox="0 0 220 90" aria-hidden="true"><defs><filter id="hlg" x="-40%" y="-120%" width="180%" height="340%"><feGaussianBlur stdDeviation="1.6" result="b1"/><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b2"/><feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge></filter><radialGradient id="hlp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#e8f0ff"/><stop offset=".7" stop-color="#7f9fe0" stop-opacity=".5"/><stop offset="1" stop-color="#3a4f90" stop-opacity="0"/></radialGradient><linearGradient id="hll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2233" stop-opacity=".55"/><stop offset="1" stop-color="#05070c" stop-opacity=".15"/></linearGradient></defs><path class="hl-lens" d="M14 34 L64 16 L206 20 L212 50 L170 72 L22 66 Z" fill="url(#hll)"/><g filter="url(#hlg)"><path class="hl-drl" d="M40 58 L118 54 L190 30 M118 54 L194 62"/><circle cx="78" cy="40" r="9" fill="url(#hlp)"/><circle cx="112" cy="38" r="8" fill="url(#hlp)"/></g></svg></div>
    <span class="hl-ground"></span>
  </div>
  <div class="intro-logo-wrap"><img class="intro-logo" src="/media/logo-2000.webp" width="2000" height="1190" alt="" decoding="async" fetchpriority="high"></div>
</div>
<a class="skip" href="#main">Zum Inhalt springen</a>
<div class="aurora" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i></div>
<div class="cursor-glow" aria-hidden="true"></div>
<div class="progress" aria-hidden="true"></div>
<canvas class="venom" aria-hidden="true"></canvas>
<div class="cur" aria-hidden="true"><i class="cur-dot"></i><i class="cur-ring"><span class="cur-label"></span></i></div>

<header class="topbar" id="topbar">
  <a class="topbar-logo" href="#top" aria-label="EENS ONE – zum Seitenanfang">
    <img src="/media/logo-480.webp" width="480" height="286" alt="EENS">
  </a>
  <nav class="topnav" aria-label="Hauptnavigation">
    <a href="#musik">Musik</a>
    <a href="#visuals">Videos</a>
    <a href="#artists">Artists</a>
    <a href="#shop">Shop</a>
  </nav>
  <a class="pill magnetic" href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-spotify"/></svg><span>Spotify</span>
  </a>
  <button class="menu-btn magnetic" type="button" aria-expanded="false" aria-controls="mega" aria-label="Menü öffnen"><span class="menu-txt">Menü</span><i aria-hidden="true"></i></button>
</header>

<div class="mega" id="mega" hidden>
  <div class="mega-inner">
    <nav class="mega-nav" aria-label="Menü">
      <a href="#musik" data-img="0"><small>01</small><span>Musik</span><em>Jetzt reinhören</em></a>
      <a href="#visuals" data-img="1"><small>02</small><span>Videos</span><em>Ausschnitte aus den Musikvideos</em></a>
      <a href="#artists" data-img="2"><small>03</small><span>Artists</span><em>EENS, Nado &amp; Lara</em></a>
      <a href="#shop" data-img="3"><small>04</small><span>Shop</span><em>Hoodies, Caps &amp; Bandanas</em></a>
    </nav>
    <div class="mega-media" aria-hidden="true">
      <img data-src="/media/cover-ein-platz-bleibt-frei.webp" width="900" height="900" alt="" decoding="async" class="on">
      <img data-src="/media/reel-club.webp" width="480" height="720" alt="" decoding="async">
      <img data-src="/media/artist-eens.webp" width="720" height="900" alt="" decoding="async">
      <img data-src="/media/reel-hoodie.webp" width="480" height="720" alt="" decoding="async">
    </div>
    <div class="mega-foot">
      <a href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener">Spotify ↗</a>
      <a href="__SHOP__" target="_blank" rel="noopener">Shop ↗</a>
      <a href="https://www.instagram.com/eens_official/" target="_blank" rel="noopener">Instagram ↗</a>
      <a href="https://www.tiktok.com/@eens.official" target="_blank" rel="noopener">TikTok ↗</a>
      <button class="share-btn" type="button" data-share>Seite teilen ↗</button>
    </div>
  </div>
</div>

<main id="main">

<section class="hero" id="top" aria-labelledby="hero-title">
  <div class="hero-media">
    <picture>
      <source media="(min-width: 900px)" srcset="/media/hero-poster.webp" width="1280" height="720">
      <img class="hero-poster" src="/media/hero-poster-mobile.webp" width="512" height="804" alt="EENS-Flagge über einer Yacht im Sonnenuntergang – KI-generierte Szene aus dem Video La Familia" fetchpriority="high" decoding="async">
    </picture>
    <div class="hero-video-slot" data-video-slot data-hero data-webm="/media/hero-lafamilia.webm" data-mp4="/media/hero-lafamilia.mp4"></div>
  </div>
  <div class="hero-shade" aria-hidden="true"></div>
  <div class="hero-spot" aria-hidden="true"></div>
  <div class="grain" aria-hidden="true"></div>

  <div class="hero-inner">
    <div class="hero-logo-wrap"><img class="hero-logo" src="/media/logo-1200.webp" width="1200" height="714" alt="EENS – silberner Schriftzug über drei Balken"><span class="logo-shine" aria-hidden="true"></span></div>
    <p class="eyebrow"><span class="live-dot" aria-hidden="true"></span>EENS ONE · Unabhängiges Label</p>
    <h1 id="hero-title" class="hero-title" data-split>Rap, Hip-Hop &amp; R&amp;B von<br><em class="chrome">EENS, Nado &amp; Lara.</em></h1>
    <p class="hero-sub">EENS ONE ist ein unabhängiges Label. Alle drei Acts sind KI-generiert, die Songs findest du auf Spotify.</p>
    <div class="hero-ctas">
      <a class="btn btn-silver magnetic" href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-spotify"/></svg>
        Auf Spotify hören
      </a>
      <button class="btn btn-ghost magnetic" type="button" data-share><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Seite teilen</button>
    </div>
  </div>

  <div class="hero-foot" aria-hidden="true">
    <span>Aus dem Video · La Familia · KI-generiert</span>
    <span class="hero-scroll">Scroll</span>
  </div>
</section>

<div class="marquee" aria-hidden="true">
  <div class="marquee-row" data-marquee="1"><span>La Familia</span><b>✦</b><span class="o">All In</span><b>✦</b><span>Trade It All</span><b>✦</b><span class="o">Immer Leiser</span><b>✦</b><span>La Familia</span><b>✦</b><span class="o">All In</span><b>✦</b><span>Trade It All</span><b>✦</b><span class="o">Immer Leiser</span><b>✦</b></div>
  <div class="marquee-row" data-marquee="-1"><span class="o">EENS</span><b>—</b><span>Nado</span><b>—</b><span class="o">Lara</span><b>—</b><span>EENS ONE</span><b>—</b><span class="o">EENS</span><b>—</b><span>Nado</span><b>—</b><span class="o">Lara</span><b>—</b><span>EENS ONE</span><b>—</b></div>
</div>

<section class="section" id="musik" aria-labelledby="musik-title">
  <div class="section-head reveal">
    <p class="index">01 / Musik</p>
    <h2 id="musik-title" data-split>Jetzt<br><em class="chrome">reinhören.</em></h2>
    <p class="lead">Folge EENS und Nado auf Spotify, dann landen neue Songs automatisch in deinem Release Radar.</p>
  </div>

  <div class="listen">
    <div class="cover-stage reveal">
      <img class="cover-aura" src="/media/cover-ein-platz-bleibt-frei.webp" width="900" height="900" alt="" loading="lazy" decoding="async">
      <div class="vinyl" aria-hidden="true"></div>
      <a class="cover" href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener" data-tilt data-cursor="Hören">
        <img src="/media/cover-ein-platz-bleibt-frei.webp" width="900" height="900" loading="lazy" decoding="async" alt="Cover: Ein Platz bleibt frei – EENS">
        <span class="holo" aria-hidden="true"></span>
        <span class="cover-label"><small>EENS · Aus dem Katalog</small><span>Ein Platz bleibt frei <b aria-hidden="true">↗</b></span></span>
      </a>
    </div>

    <div class="player reveal">
      <div class="player-tabs" role="tablist" aria-label="Artist wählen">
        <button class="player-tab" role="tab" aria-selected="true" data-artist="eens">EENS</button>
        <button class="player-tab" role="tab" aria-selected="false" data-artist="nado">Nado</button>
      </div>
      <div class="player-box" id="player-box">
        <div class="player-gate">
          <div class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <p class="player-gate-title" id="player-title">EENS auf Spotify</p>
          <p class="player-gate-note">Der eingebettete Player wird erst nach deinem Klick geladen. Dabei werden Daten an Spotify übertragen. <a href="/datenschutz.html">Datenschutz</a></p>
          <div class="player-gate-actions">
            <button class="btn btn-silver" type="button" id="player-load">Player laden</button>
            <a class="btn btn-ghost" id="player-direct" href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener">Direkt in Spotify <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </div>
      <ul class="platforms" id="platforms" aria-label="Weitere Plattformen"></ul>
    </div>
  </div>
</section>

<section class="reel" id="visuals" aria-labelledby="reel-title">
  <div class="reel-sticky">
    <div class="reel-head">
      <p class="index">02 / Videos</p>
      <h2 id="reel-title">Aus den<br><em class="chrome">Videos.</em></h2>
      <p class="lead">Ausschnitte aus den Musikvideos. Alle Personen in den Videos sind KI-generiert.</p>
      <div class="link-row reel-cta">
        <a class="btn btn-silver magnetic" href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-spotify"/></svg>Songs auf Spotify</a>
      </div>
    </div>
    <div class="reel-track" id="reel-track">
      <figure class="clip g-ice" data-tilt data-cursor="Video">
        <img src="/media/reel-familia.webp" width="480" height="720" loading="lazy" decoding="async" alt="EENS-Flagge über der Yacht, Crew im Gegenlicht">
        <div data-video-slot data-lazy data-webm="/media/reel-familia.webm" data-mp4="/media/reel-familia.mp4"></div>
        <figcaption><small>EENS</small>La Familia</figcaption>
      </figure>
      <figure class="clip g-crimson" data-tilt data-cursor="Video">
        <img src="/media/reel-club.webp" width="480" height="720" loading="lazy" decoding="async" alt="Nado am Mikrofon im Club, rotes und gelbes Licht">
        <div data-video-slot data-lazy data-webm="/media/reel-club.webm" data-mp4="/media/reel-club.mp4"></div>
        <figcaption><small>Nado</small>All In</figcaption>
      </figure>
      <figure class="clip g-violet" data-tilt data-cursor="Video">
        <img src="/media/reel-lara.webp" width="480" height="720" loading="lazy" decoding="async" alt="Lara vor der Skyline bei Nacht und am Flügel unter Kronleuchtern">
        <div data-video-slot data-lazy data-webm="/media/reel-lara.webm" data-mp4="/media/reel-lara.mp4"></div>
        <figcaption><small>Lara</small>Immer Leiser</figcaption>
      </figure>
      <figure class="clip g-ice" data-tilt data-cursor="Video">
        <img src="/media/reel-trade.webp" width="480" height="720" loading="lazy" decoding="async" alt="Regen auf schwarzem Lack, dann Nado bei Nacht">
        <div data-video-slot data-lazy data-webm="/media/reel-trade.webm" data-mp4="/media/reel-trade.mp4"></div>
        <figcaption><small>EENS &amp; Nado</small>Trade It All</figcaption>
      </figure>
      <figure class="clip g-crimson" data-tilt data-cursor="Video">
        <img src="/media/reel-skyline.webp" width="480" height="720" loading="lazy" decoding="async" alt="Nado vor der Skyline bei Nacht">
        <div data-video-slot data-lazy data-webm="/media/reel-skyline.webm" data-mp4="/media/reel-skyline.mp4"></div>
        <figcaption>EENS ONE</figcaption>
      </figure>
      <figure class="clip g-violet" data-tilt data-cursor="Video">
        <img src="/media/reel-villa.webp" width="480" height="720" loading="lazy" decoding="async" alt="Nado mit maskierter Begleitung vor einer Villa bei Nacht">
        <div data-video-slot data-lazy data-webm="/media/reel-villa.webm" data-mp4="/media/reel-villa.mp4"></div>
        <figcaption>EENS ONE</figcaption>
      </figure>
      <figure class="clip g-ice" data-tilt data-cursor="Video">
        <img src="/media/reel-mask.webp" width="480" height="720" loading="lazy" decoding="async" alt="Maskiertes Gesicht in Zeitlupe">
        <div data-video-slot data-lazy data-webm="/media/reel-mask.webm" data-mp4="/media/reel-mask.mp4"></div>
        <figcaption>EENS ONE</figcaption>
      </figure>
    </div>
  </div>
</section>

<section class="statement" aria-label="Über EENS ONE">
  <p class="fill-text" data-fill>EENS, Nado und Lara sind keine echten Menschen. Musik, Stimmen und Bilder entstehen mit KI. Die Ideen, Texte und Entscheidungen kommen von uns.</p>
</section>

<section class="section" id="artists" aria-labelledby="artists-title">
  <div class="section-head reveal">
    <p class="index">03 / Artists</p>
    <h2 id="artists-title" data-split>Die<br><em class="chrome">Artists.</em></h2>
  </div>
  <div class="artists">
    <a class="artist g-ice reveal" href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener" data-tilt data-cursor="Hören">
      <div class="artist-img">
        <img src="/media/artist-eens.webp" width="720" height="900" loading="lazy" decoding="async" alt="EENS: KI-generiertes, maskiertes Duo">
        <div data-video-slot data-lazy data-hover data-webm="/media/reel-familia.webm" data-mp4="/media/reel-familia.mp4"></div>
        <span class="holo" aria-hidden="true"></span>
      </div>
      <p class="artist-role">01 · Duo</p>
      <h3>EENS</h3>
      <p>Ein Mann, eine Frau, beide maskiert und beide KI-generiert. Rap mit Melodie, das Hauptprojekt von EENS ONE.</p>
      <span class="artist-cta">EENS hören <b aria-hidden="true">↗</b></span>
    </a>
    <a class="artist g-crimson reveal" href="https://open.spotify.com/artist/6rwqTrNLO4Mo8DHc6JGeNd" target="_blank" rel="noopener" data-tilt data-cursor="Hören">
      <div class="artist-img">
        <img src="/media/artist-nado.webp" width="720" height="1279" loading="lazy" decoding="async" alt="Nado: KI-generierter Rapper">
        <div data-video-slot data-lazy data-hover data-webm="/media/reel-club.webm" data-mp4="/media/reel-club.mp4"></div>
        <span class="holo" aria-hidden="true"></span>
      </div>
      <p class="artist-role">02 · Rap</p>
      <h3>Nado</h3>
      <p>KI-generierter Rapper. Direkt, trocken und mit Druck.</p>
      <span class="artist-cta">Nado hören <b aria-hidden="true">↗</b></span>
    </a>
    <a class="artist g-violet reveal" href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener" data-tilt data-cursor="Hören">
      <div class="artist-img">
        <img src="/media/artist-lara.webp" width="720" height="900" loading="lazy" decoding="async" alt="Lara: KI-generierte Sängerin">
        <div data-video-slot data-lazy data-hover data-webm="/media/reel-lara.webm" data-mp4="/media/reel-lara.mp4"></div>
        <span class="holo" aria-hidden="true"></span>
      </div>
      <p class="artist-role">03 · Gesang</p>
      <h3>Lara</h3>
      <p>KI-generierte Sängerin. Piano und ruhigere Songs.</p>
      <span class="artist-cta">Über EENS auf Spotify <b aria-hidden="true">↗</b></span>
    </a>
  </div>
</section>

<section class="shop" id="shop" aria-labelledby="shop-title">
  <div class="shop-grid">
    <div class="shop-visual reveal">
      <div class="shop-frame">
        <img src="/media/reel-hoodie.webp" width="480" height="720" loading="lazy" decoding="async" alt="Schwarzer Hoodie mit Aufdruck „EENS La Familia“ – KI-generierte Szene aus dem Video">
        <div data-video-slot data-lazy data-webm="/media/reel-hoodie.webm" data-mp4="/media/reel-hoodie.mp4"></div>
      </div>
      <span class="shop-badge" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="circ" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0"/></defs><text><textPath href="#circ">EENS ONE · COLLECTION · EENS ONE · COLLECTION ·</textPath></text></svg></span>
    </div>
    <div class="shop-copy reveal">
      <p class="index">04 / Shop</p>
      <h2 id="shop-title" data-split>EENS ONE<br><em class="chrome">Merch.</em></h2>
      <p class="lead">Hoodies, Caps und Bandanas gibt es im offiziellen Shop.</p>
      <ul class="shop-items">
        <li><span>01</span>Hoodie</li>
        <li><span>02</span>Cap</li>
        <li><span>03</span>Bandana</li>
      </ul>
      <a class="btn btn-silver btn-lg magnetic" href="__SHOP__" target="_blank" rel="noopener">Zum Shop <span aria-hidden="true">↗</span></a>
      <p class="fine">Der Shop wird über Fourthwall betrieben und öffnet sich in einem neuen Tab.</p>
    </div>
  </div>
</section>

<section class="world" aria-labelledby="world-title">
  <div class="world-media" data-parallax="0.12">
    <img src="/media/reel-villa.webp" width="480" height="720" loading="lazy" decoding="async" alt="">
    <div data-video-slot data-lazy data-webm="/media/reel-villa.webm" data-mp4="/media/reel-villa.mp4"></div>
  </div>
  <div class="world-copy reveal">
    <p class="index">05 / Social</p>
    <h2 id="world-title" data-split>Mehr auf<br><em class="chrome">Social Media.</em></h2>
    <p class="lead">Neue Clips gibt es auf Instagram und TikTok.</p>
    <div class="link-row">
      <a class="btn btn-ghost magnetic" href="https://www.instagram.com/eens_official/" target="_blank" rel="noopener">Instagram <span aria-hidden="true">↗</span></a>
      <a class="btn btn-ghost magnetic" href="https://www.tiktok.com/@eens.official" target="_blank" rel="noopener">TikTok <span aria-hidden="true">↗</span></a>
      <button class="btn btn-silver magnetic" type="button" data-share>Seite teilen <span aria-hidden="true">↗</span></button>
    </div>
  </div>
</section>

<section class="section faq" aria-labelledby="faq-title">
  <div class="section-head reveal">
    <p class="index">06 / FAQ</p>
    <h2 id="faq-title">Häufige<br><em class="chrome">Fragen.</em></h2>
  </div>
  <div class="faq-list reveal">
    <details><summary>Wo höre ich die Musik von EENS und Nado?</summary><p>Über die offiziellen Spotify-Profile von <a href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener">EENS</a> und <a href="https://open.spotify.com/artist/6rwqTrNLO4Mo8DHc6JGeNd" target="_blank" rel="noopener">Nado</a>. Laras Link führt aktuell zum Spotify-Profil von EENS.</p></details>
    <details><summary>Wo gibt es Merch von EENS ONE?</summary><p>Im offiziellen <a href="__SHOP__" target="_blank" rel="noopener">EENS ONE Shop</a>. Neuigkeiten zu Drops findest du auf <a href="https://www.instagram.com/eens_official/" target="_blank" rel="noopener">Instagram</a>.</p></details>
    <details><summary>Sind EENS, Nado und Lara echte Menschen?</summary><p>Nein. Alle drei sind KI-generierte, fiktive Figuren, auch das Duo EENS. Musik, Stimmen und Bilder entstehen mit generativer KI. Konzepte, Texte und kreative Leitung liegen bei Menschen. <a href="#transparenz" data-open-dialog="transparenz">Mehr zur KI-Transparenz</a>.</p></details>
    <details><summary>Wie erreiche ich EENS ONE?</summary><p>Für Anfragen schreibe an <a href="mailto:contact@eensmusic.com">contact@eensmusic.com</a>.</p></details>
  </div>
</section>

<section class="about" aria-labelledby="about-title">
  <div class="reveal">
    <p class="index">Das Label</p>
    <h2 id="about-title">Über<br><em class="chrome">EENS ONE.</em></h2>
  </div>
  <p class="reveal"><strong>EENS ONE</strong> ist ein unabhängiges Label für Deutschrap, Hip-Hop und R&amp;B. Unter dem Label erscheinen die KI-generierten Acts EENS, Nado und Lara. Musik, Stimmen und Videos entstehen mit generativer KI, Konzepte, Texte und kreative Leitung kommen von Menschen. Die Songs gibt es auf Spotify, Merch im offiziellen Shop.</p>
  <div class="link-row reveal">
    <a class="btn btn-silver magnetic" href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-spotify"/></svg>EENS auf Spotify</a>
    <button class="btn btn-ghost magnetic" type="button" data-share><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Seite teilen</button>
  </div>
</section>

</main>

<footer class="footer">
  <div class="footer-big" aria-hidden="true">EENS ONE</div>
  <a class="footer-logo" href="#top"><img src="/media/logo-480.webp" width="480" height="286" loading="lazy" alt="EENS – silbernes Logo"></a>
  <nav class="footer-links" aria-label="Rechtliches und Kontakt">
    <a href="/impressum.html">Impressum</a>
    <a href="/datenschutz.html">Datenschutz</a>
    <a href="#transparenz" data-open-dialog="transparenz">KI-Transparenz</a>
    <a href="mailto:contact@eensmusic.com">Kontakt</a>
    <a href="https://www.instagram.com/eens_official/" target="_blank" rel="noopener">Instagram</a>
    <a href="https://www.tiktok.com/@eens.official" target="_blank" rel="noopener">TikTok</a>
    <button class="share-btn" type="button" data-share>Teilen</button>
  </nav>
  <p class="disclosure"><strong>KI-Hinweis:</strong> EENS, Nado und Lara sind KI-generierte, fiktive Figuren. Musik, Stimmen, Bilder und Videos entstehen mit generativer KI. Konzepte, Texte und kreative Leitung liegen bei Menschen.</p>
  <p class="copy">© EENS ONE</p>
</footer>

<button class="to-top magnetic" type="button" aria-label="Nach oben"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>

<nav class="dock" aria-label="Schnellzugriff">
  <a class="dock-btn dock-spotify" href="https://open.spotify.com/artist/3g49F3UXe5yHol0EzOYQRy" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-spotify"/></svg>Spotify
  </a>
  <button class="dock-btn dock-share" type="button" data-share><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Teilen</button>
</nav>

<div class="toast" role="status" aria-live="polite"></div>

<dialog id="transparenz" aria-labelledby="transparenz-title">
  <button class="dialog-close" type="button" aria-label="Schließen" data-close-dialog>×</button>
  <p class="index">EENS ONE / Transparenz</p>
  <h2 id="transparenz-title">KI-Transparenz</h2>
  <p>EENS (ein Mann und eine Frau), Nado und Lara sind KI-generierte, fiktive Figuren. Es handelt sich nicht um echte Personen.</p>
  <p>Musik, Stimmen, Bilder und Videos entstehen mit generativer KI beziehungsweise mit KI-Unterstützung. Konzepte, Texte, künstlerische Auswahl und kreative Leitung liegen bei Menschen.</p>
</dialog>

<svg class="sprite" width="0" height="0" aria-hidden="true">
  <symbol id="i-spotify" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor"/><g fill="none" stroke="var(--cut, #08090a)" stroke-width="1.7" stroke-linecap="round"><path d="M6 9.2c4-1.3 8-1 12 1M7 12.3c3.4-1 6.7-.7 10 1M8 15.3c2.7-.7 5.3-.4 8 .7"/></g></symbol>
</svg>

<script src="/assets/site.js?v=__V__" defer></script>
</body>
</html>
````

### `eens-relaunch/src/site.css`

````css
/* EENS ONE – Relaunch v2. Schwarz · Chrom · Farbe aus den Bildern. Keine externen Ressourcen. */
@font-face{font-family:"Bodoni Moda";font-style:normal;font-weight:400 900;font-display:swap;src:url(/fonts/bodoni-moda-latin-wght-normal.woff2) format("woff2-variations"),url(/fonts/bodoni-moda-latin-wght-normal.woff2) format("woff2")}
@font-face{font-family:"Bodoni Moda";font-style:italic;font-weight:400 900;font-display:swap;src:url(/fonts/bodoni-moda-latin-wght-italic.woff2) format("woff2-variations"),url(/fonts/bodoni-moda-latin-wght-italic.woff2) format("woff2")}
@font-face{font-family:"Jost";font-style:normal;font-weight:100 900;font-display:swap;src:url(/fonts/jost-latin-wght-normal.woff2) format("woff2-variations"),url(/fonts/jost-latin-wght-normal.woff2) format("woff2")}
@font-face{font-family:"Bodoni Fallback";src:local("Georgia"),local("Times New Roman");size-adjust:94%;ascent-override:96%;descent-override:26%}
@font-face{font-family:"Jost Fallback";src:local("Arial"),local("Helvetica");size-adjust:93%;ascent-override:104%;descent-override:30%}

:root{
  --ink:#060708;--char:#0f1012;--char-2:#16171a;
  --line:rgba(225,229,234,.12);--line-strong:rgba(225,229,234,.28);
  --silver:#c4c6c9;--silver-hi:#eef0f2;--mute:#8f9398;--white:#f6f7f8;
  --c-ice:#5f9dff;--c-crimson:#ff2a55;--c-violet:#a46bff;
  --chrome:linear-gradient(100deg,#8d929a 0%,#ffffff 18%,#9fb8ff 34%,#f2f3f5 50%,#c9b2ff 66%,#ffffff 82%,#8d929a 100%);
  --serif:"Bodoni Moda","Bodoni Fallback",Georgia,serif;
  --sans:"Jost","Jost Fallback",Arial,sans-serif;
  --gutter:clamp(16px,4.5vw,64px);--max:1240px;
  --ease:cubic-bezier(.2,.7,.1,1);--ease-out:cubic-bezier(.16,1,.3,1);
  --dock-h:calc(68px + env(safe-area-inset-bottom));
}
.g-ice{--glow:var(--c-ice)}.g-crimson{--glow:var(--c-crimson)}.g-violet{--glow:var(--c-violet)}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;background:var(--ink);overflow-x:clip}
body{margin:0;background:var(--ink);color:var(--silver);font:400 17px/1.65 var(--sans);letter-spacing:.01em;-webkit-font-smoothing:antialiased;overflow-x:hidden;overflow-x:clip;padding-bottom:var(--dock-h)}
img,video{display:block;max-width:100%;height:auto}
a{color:inherit}
h1,h2,h3{font-family:var(--serif);font-weight:400;color:var(--white);line-height:1.02;letter-spacing:-.01em;margin:0}
h2{font-size:clamp(42px,7vw,104px)}
h2 em,h1 em{font-style:italic}
p{margin:0 0 1em}
.skip{position:absolute;left:-999px;top:8px;z-index:100;background:var(--white);color:var(--ink);padding:10px 14px}
.skip:focus{left:8px}
:focus-visible{outline:2px solid var(--silver-hi);outline-offset:3px}
.sprite{position:absolute;width:0;height:0;overflow:hidden}
main,footer{position:relative;z-index:1}

/* Chrom-Schrift mit wanderndem Glanz */
.chrome{background:var(--chrome);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;padding-right:.08em}
@keyframes chrome{to{background-position:-220% 0}}

.index{display:flex;align-items:center;gap:12px;font:500 12px/1.4 var(--sans);letter-spacing:.32em;text-transform:uppercase;color:var(--mute);margin:0 0 22px}
.index::before{content:"";width:28px;height:1px;background:linear-gradient(90deg,var(--silver),transparent)}
.lead{font-size:clamp(17px,1.5vw,20px);color:var(--silver);max-width:46ch}
.fine{font-size:13px;color:var(--mute);margin-top:16px}

/* Hintergrund-Aurora (nur transform, kein Blur-Filter) */
.aurora{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden}
.aurora i{position:absolute;width:70vmax;height:70vmax;border-radius:50%;opacity:.16}
.aurora .a1{background:radial-gradient(closest-side,var(--c-ice),transparent);left:-25vmax;top:10vh}
.aurora .a2{background:radial-gradient(closest-side,var(--c-crimson),transparent);right:-30vmax;top:60vh;opacity:.11}
.aurora .a3{background:radial-gradient(closest-side,var(--c-violet),transparent);left:40vw;top:30vh;opacity:.10}

.cursor-glow{position:fixed;left:0;top:0;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;pointer-events:none;z-index:2;background:radial-gradient(closest-side,rgba(170,190,255,.14),rgba(164,107,255,.06) 50%,transparent);opacity:0;transition:opacity .6s;will-change:transform}
.has-cursor .cursor-glow{opacity:1}
.progress{position:fixed;left:0;top:0;right:0;height:2px;z-index:60;background:var(--chrome);background-size:200% 100%;transform-origin:0 50%;transform:scaleX(0);will-change:transform}

/* Buttons */
.btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 26px;border-radius:999px;font:500 14px/1 var(--sans);letter-spacing:.14em;text-transform:uppercase;text-decoration:none;white-space:nowrap;transition:transform .45s var(--ease-out),background-color .35s,color .35s,border-color .35s,box-shadow .45s;overflow:hidden;isolation:isolate}
.btn svg{width:20px;height:20px;flex:none}
.btn-silver{background:linear-gradient(180deg,#f6f7f9 0%,#cdd0d4 55%,#aeb2b8 100%);color:#08090a;box-shadow:0 0 0 1px rgba(255,255,255,.4) inset,0 10px 30px rgba(0,0,0,.4),0 0 40px rgba(159,184,255,.18)}
.btn-silver::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.9) 50%,transparent 70%);transform:translateX(-120%);transition:transform .9s var(--ease)}
.btn-silver:hover::after{transform:translateX(120%)}
.btn-silver:hover{box-shadow:0 0 0 1px rgba(255,255,255,.7) inset,0 16px 44px rgba(0,0,0,.45),0 0 60px rgba(159,184,255,.35)}
.btn-silver svg,.dock-spotify svg{color:#08090a;--cut:#d4d7da}
.btn-ghost{border:1px solid var(--line-strong);color:var(--white);background:rgba(6,7,8,.55)}
.btn-ghost:hover{border-color:var(--silver);background:rgba(238,240,242,.08);box-shadow:0 0 40px rgba(164,107,255,.2)}
.btn-lg{min-height:60px;padding:0 38px;font-size:15px}
.link-row{display:flex;flex-wrap:wrap;gap:12px}

/* Topbar */
.topbar{position:fixed;inset:0 0 auto;z-index:50;display:flex;align-items:center;gap:24px;height:68px;padding:0 var(--gutter);transition:background-color .4s,border-color .4s;border-bottom:1px solid transparent}
.topbar.is-solid{background:rgba(6,7,8,.92);border-bottom-color:var(--line)}
.topbar-logo{display:block;width:62px;margin-right:auto}
.topnav{display:none;gap:34px}
.topnav a{position:relative;font:500 13px/1 var(--sans);letter-spacing:.24em;text-transform:uppercase;text-decoration:none;color:var(--silver);transition:color .3s}
.topnav a::after{content:"";position:absolute;left:0;right:0;bottom:-8px;height:1px;background:var(--chrome);transform:scaleX(0);transform-origin:left;transition:transform .5s var(--ease-out)}
.topnav a:hover{color:var(--white)}.topnav a:hover::after{transform:scaleX(1)}
.pill{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:999px;border:1px solid var(--line-strong);font:500 12px/1 var(--sans);letter-spacing:.18em;text-transform:uppercase;text-decoration:none;color:var(--white);background:rgba(6,7,8,.6);transition:border-color .3s,background-color .3s,box-shadow .3s}
.pill:hover{border-color:var(--silver);box-shadow:0 0 30px rgba(159,184,255,.25)}
.pill svg{width:18px;height:18px;color:var(--silver-hi);--cut:#08090a}

/* Hero */
.hero{position:relative;min-height:100vh;min-height:100svh;display:flex;align-items:flex-end;overflow:hidden;isolation:isolate;background:var(--ink)}
.hero-media{position:absolute;inset:0;z-index:-3;transform:scale(calc(1.04 + var(--hp,0)*.12));transform-origin:60% 40%;will-change:transform}
.hero-media picture,.hero-poster{position:absolute;inset:0;width:100%;height:100%}
.hero-poster,.hero-video-slot video{object-fit:cover;object-position:50% 30%}
.hero-shade{position:absolute;inset:0;z-index:-2;background:linear-gradient(180deg,rgba(6,7,8,.6) 0%,rgba(6,7,8,0) 18%,rgba(6,7,8,0) 34%,rgba(6,7,8,.84) 66%,var(--ink) 100%)}
.hero-spot{position:absolute;inset:0;z-index:-2;pointer-events:none;background:radial-gradient(600px circle at var(--mx,70%) var(--my,40%),rgba(159,184,255,.12),transparent 60%)}
.grain{position:absolute;inset:0;z-index:-1;pointer-events:none;opacity:.05;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .9 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.hero-inner{position:relative;width:100%;max-width:calc(var(--max) + 2*var(--gutter));margin:0 auto;padding:110px var(--gutter) calc(28px + var(--dock-h));transform:translate3d(0,calc(var(--hp,0)*-90px),0);opacity:calc(1 - var(--hp,0)*1.2)}
.hero-logo-wrap{position:relative;display:none;width:clamp(150px,22vw,300px);margin:0 0 clamp(18px,3vh,34px)}
.hero-logo{width:100%;height:auto;filter:drop-shadow(0 6px 30px rgba(0,0,0,.6))}
.logo-shine{position:absolute;inset:0;pointer-events:none;-webkit-mask:url(/media/logo-1200.webp) center/contain no-repeat;mask:url(/media/logo-1200.webp) center/contain no-repeat;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.95) 48%,rgba(170,190,255,.8) 52%,transparent 65%);background-size:300% 100%;background-position:150% 0;animation:shine 5.5s var(--ease) 1.2s infinite}
@keyframes shine{0%{background-position:150% 0}45%,100%{background-position:-60% 0}}
.eyebrow{display:flex;align-items:center;gap:10px;font:500 10px/1.4 var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--silver);margin:0 0 14px}
.live-dot{width:8px;height:8px;border-radius:50%;background:var(--c-crimson);box-shadow:0 0 0 0 rgba(255,42,85,.6);animation:pulse 2s infinite;flex:none}
@keyframes pulse{70%{box-shadow:0 0 0 12px rgba(255,42,85,0)}100%{box-shadow:0 0 0 0 rgba(255,42,85,0)}}
.hero-title{font-size:clamp(40px,6.2vw,96px);max-width:16ch;text-shadow:0 4px 40px rgba(0,0,0,.45)}
.hero-sub{max-width:38ch;margin:18px 0 0;color:var(--silver);font-size:clamp(16px,1.4vw,19px)}
.hero-ctas{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:clamp(20px,3.4vh,36px);max-width:520px}
.hero-ctas .btn{padding:0 8px;gap:7px;font-size:12px;letter-spacing:.04em}
.hero-ctas .btn svg{width:18px;height:18px}
.hero-foot{display:none}

/* Wort-Reveal (data-split) */
.w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.1em;margin-bottom:-.1em}
.w>span{display:inline-block}
.js [data-split] .w>span{transform:translate3d(0,105%,0) rotate(4deg);transition:transform 1.1s var(--ease-out);transition-delay:calc(var(--i,0)*70ms)}
.js [data-split].in .w>span,.js .in [data-split] .w>span{transform:none}

/* Marquee */
.marquee{position:relative;z-index:1;overflow:hidden;padding:clamp(28px,5vw,60px) 0;border-block:1px solid var(--line);background:linear-gradient(180deg,var(--ink),rgba(15,16,18,.8),var(--ink))}
.marquee-row{display:flex;width:max-content;align-items:center;gap:clamp(18px,3vw,40px);font:italic 400 clamp(46px,9vw,140px)/1.05 var(--serif);color:var(--white);white-space:nowrap;will-change:transform}
.marquee-row+.marquee-row{margin-top:clamp(4px,1vw,12px)}
.marquee-row .o{color:transparent;-webkit-text-stroke:1px rgba(238,240,242,.55);font-style:normal}
.marquee-row b{font:400 .4em/1 var(--sans);color:var(--c-violet);text-shadow:0 0 20px var(--c-violet)}
.marquee-row+.marquee-row b{color:var(--c-ice);text-shadow:0 0 20px var(--c-ice)}

/* Sections */
.section{max-width:calc(var(--max) + 2*var(--gutter));margin:0 auto;padding:clamp(80px,12vw,170px) var(--gutter)}
.section-head{margin-bottom:clamp(40px,6vw,80px)}
.section-head .lead{margin-top:24px}

/* Listen */
.listen{display:grid;gap:clamp(40px,5vw,72px);align-items:center}
.cover-stage{position:relative;max-width:560px}
.cover-aura{position:absolute;inset:6%;width:88%;height:88%;object-fit:cover;filter:blur(60px) saturate(1.8);opacity:.8;transform:scale(1.15);pointer-events:none}
.vinyl{position:absolute;top:5%;right:5%;width:90%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#0b0b0c 0 15%,#d7dade 15.5% 17%,#0b0b0c 17.5% 19%,transparent 19.5%),repeating-radial-gradient(circle,#101113 0 2px,#1b1c1f 2.5px 3px),#101113;box-shadow:0 20px 60px rgba(0,0,0,.6);transition:transform 1.2s var(--ease-out);animation:spin 6s linear infinite paused}
.cover-stage:hover .vinyl{animation-play-state:running}
.cover-stage:hover .vinyl,.cover-stage.in .vinyl{transform:translateX(30%)}
@keyframes spin{to{rotate:360deg}}
.cover{position:relative;display:block;overflow:hidden;border-radius:6px;text-decoration:none;background:var(--char);transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .6s var(--ease);box-shadow:0 40px 100px rgba(0,0,0,.6)}
.cover img{width:100%;aspect-ratio:1;object-fit:cover;transition:transform 1.2s var(--ease)}
.cover:hover img{transform:scale(1.05)}
.holo{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(500px circle at var(--hx,50%) var(--hy,50%),rgba(255,255,255,.35),transparent 45%),linear-gradient(115deg,transparent 20%,rgba(95,157,255,.35) 38%,rgba(164,107,255,.35) 50%,rgba(255,42,85,.25) 62%,transparent 80%);background-size:100% 100%,250% 250%;background-position:0 0,var(--hx,50%) var(--hy,50%)}
.cover:hover .holo,.artist:hover .holo{opacity:1}
.cover-label{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;gap:4px;padding:60px 22px 20px;background:linear-gradient(transparent,rgba(6,7,8,.92));font:italic 400 clamp(24px,2.6vw,34px)/1.05 var(--serif);color:var(--white)}
.cover-label small{font:500 11px/1.3 var(--sans);letter-spacing:.26em;text-transform:uppercase;color:var(--silver)}
.cover-label b{font-family:var(--sans);font-weight:400;font-size:.7em;margin-left:6px}

.player{position:relative;border:1px solid var(--line);border-radius:10px;background:linear-gradient(180deg,rgba(22,23,26,.9),rgba(6,7,8,.9));padding:clamp(20px,2.6vw,32px);box-shadow:0 30px 80px rgba(0,0,0,.4)}
.player::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;background:linear-gradient(140deg,rgba(95,157,255,.6),transparent 35%,transparent 65%,rgba(164,107,255,.6));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}
.player-tabs{display:flex;gap:8px;margin-bottom:20px}
.player-tab{appearance:none;border:1px solid var(--line-strong);background:none;color:var(--silver);height:40px;padding:0 20px;border-radius:999px;font:500 12px/1 var(--sans);letter-spacing:.22em;text-transform:uppercase;cursor:pointer;transition:all .3s}
.player-tab[aria-selected="true"]{background:var(--silver-hi);color:var(--ink);border-color:var(--silver-hi);box-shadow:0 0 30px rgba(159,184,255,.3)}
.player-box{min-height:352px;border-radius:12px;overflow:hidden;background:var(--char-2);display:flex}
.player-box iframe{width:100%;height:352px;border:0;display:block}
.player-gate{display:flex;flex-direction:column;justify-content:center;gap:4px;padding:28px;width:100%;background:radial-gradient(120% 80% at 85% 0%,rgba(95,157,255,.16),transparent 55%),radial-gradient(90% 70% at 0% 100%,rgba(164,107,255,.14),transparent 60%)}
.eq{display:flex;align-items:flex-end;gap:4px;height:34px;margin-bottom:18px}
.eq i{width:4px;height:100%;border-radius:2px;background:linear-gradient(180deg,var(--c-ice),var(--c-violet));transform-origin:bottom;animation:eq 1.1s ease-in-out infinite alternate}
.eq i:nth-child(2){animation-delay:-.3s}.eq i:nth-child(3){animation-delay:-.6s}.eq i:nth-child(4){animation-delay:-.15s}.eq i:nth-child(5){animation-delay:-.75s}.eq i:nth-child(6){animation-delay:-.45s}.eq i:nth-child(7){animation-delay:-.9s}
@keyframes eq{0%{transform:scaleY(.15)}100%{transform:scaleY(1)}}
.player-gate-title{font:400 clamp(28px,3vw,40px)/1.05 var(--serif);color:var(--white);margin:0 0 10px}
.player-gate-note{font-size:14px;color:var(--mute);max-width:44ch}
.player-gate-note a{color:var(--silver)}
.player-gate-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
.platforms{list-style:none;margin:20px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.platforms a{display:inline-flex;align-items:center;height:36px;padding:0 14px;border:1px solid var(--line);border-radius:999px;font:500 12px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;text-decoration:none;color:var(--silver);transition:border-color .3s,color .3s,box-shadow .3s}
.platforms a:hover{border-color:var(--silver);color:var(--white);box-shadow:0 0 24px rgba(95,157,255,.25)}

/* Video-Slots allgemein */
[data-video-slot]{position:absolute;inset:0;overflow:hidden}
[data-video-slot] video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1s var(--ease)}
[data-video-slot] video.is-playing{opacity:1}
[data-hover] video.is-playing{opacity:0}
.artist:hover [data-hover] video.is-playing,[data-hover].touch-on video.is-playing{opacity:1}

/* Reel – horizontale Filmstrecke */
.reel{position:relative;z-index:1}
.reel-sticky{padding:clamp(70px,10vw,120px) 0 clamp(40px,6vw,80px);overflow:hidden}
.reel-head{max-width:calc(var(--max) + 2*var(--gutter));margin:0 auto;padding:0 var(--gutter) clamp(24px,3vw,40px)}
.reel-head .lead{margin-top:18px}
.reel-track{display:flex;gap:clamp(14px,2vw,28px);padding:20px var(--gutter) 30px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.reel-track::-webkit-scrollbar{display:none}
.clip{position:relative;flex:none;width:clamp(230px,70vw,380px);aspect-ratio:2/3;margin:0;border-radius:10px;overflow:hidden;scroll-snap-align:center;background:var(--char);box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 1px var(--line);transform:perspective(1000px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .6s var(--ease),box-shadow .6s}
.clip:hover{box-shadow:0 30px 90px rgba(0,0,0,.6),0 0 70px -10px var(--glow),0 0 0 1px var(--glow)}
.clip>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.clip figcaption{position:absolute;left:0;right:0;bottom:0;padding:70px 20px 20px;background:linear-gradient(transparent,rgba(6,7,8,.9));font:italic 400 clamp(24px,2.4vw,32px)/1.05 var(--serif);color:var(--white)}
.clip figcaption small{display:block;margin-bottom:6px;font:500 11px/1.3 var(--sans);letter-spacing:.26em;text-transform:uppercase;color:var(--glow);text-shadow:0 0 14px var(--glow)}

/* Statement – Wörter leuchten beim Scrollen auf */
.statement{position:relative;z-index:1;max-width:calc(var(--max) + 2*var(--gutter));margin:0 auto;padding:clamp(60px,10vw,140px) var(--gutter)}
.fill-text{font:400 clamp(34px,5.4vw,80px)/1.12 var(--serif);color:var(--white);margin:0;max-width:20ch}
.js .fill-text .fw{color:#686c73;transition:color .4s,text-shadow .4s}
.js .fill-text .fw.on{color:var(--white)}
.js .fill-text .fw.hot{text-shadow:0 0 30px rgba(159,184,255,.55)}

/* Artists */
.artists{display:grid;gap:clamp(44px,4vw,40px)}
.artist{display:block;text-decoration:none;color:inherit}
.artist-img{position:relative;overflow:hidden;border-radius:10px;aspect-ratio:4/5;background:var(--char);transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .6s var(--ease),box-shadow .6s;box-shadow:0 30px 80px rgba(0,0,0,.5),0 0 0 1px var(--line)}
.artist:hover .artist-img{box-shadow:0 30px 90px rgba(0,0,0,.55),0 0 80px -10px var(--glow),0 0 0 1px var(--glow)}
.artist-img>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%;transition:transform 1.2s var(--ease)}
.artist:hover .artist-img>img{transform:scale(1.06)}
.artist-role{display:flex;align-items:center;gap:10px;font:500 11px/1.4 var(--sans);letter-spacing:.28em;text-transform:uppercase;color:var(--mute);margin:24px 0 8px}
.artist-role::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--glow);box-shadow:0 0 12px var(--glow)}
.artist h3{font-size:clamp(40px,4.4vw,60px);margin-bottom:12px;transition:text-shadow .5s}
.artist:hover h3{text-shadow:0 0 40px var(--glow)}
.artist p:not(.artist-role){color:var(--silver);font-size:16px;max-width:40ch}
.artist-cta{display:inline-flex;gap:8px;font:500 12px/1 var(--sans);letter-spacing:.22em;text-transform:uppercase;color:var(--white);border-bottom:1px solid var(--line-strong);padding-bottom:6px;transition:border-color .3s}
.artist:hover .artist-cta{border-color:var(--glow)}

/* Shop */
.shop{position:relative;z-index:1;padding:clamp(80px,12vw,170px) var(--gutter);border-top:1px solid var(--line);background:radial-gradient(60% 50% at 25% 50%,rgba(164,107,255,.12),transparent 70%),radial-gradient(40% 40% at 80% 30%,rgba(95,157,255,.1),transparent 70%)}
.shop-grid{max-width:var(--max);margin:0 auto;display:grid;gap:clamp(48px,6vw,96px);align-items:center}
.shop-visual{position:relative;max-width:440px;width:100%;justify-self:center}
.shop{overflow:hidden}
.shop-frame{position:relative;aspect-ratio:2/3;border-radius:12px;overflow:hidden;isolation:isolate;box-shadow:0 40px 120px rgba(0,0,0,.7)}
.shop-frame::before{content:"";position:absolute;inset:-50%;z-index:-1;background:conic-gradient(from 0deg,var(--c-ice),#ffffff,var(--c-violet),var(--c-crimson),#c4c6c9,var(--c-ice));animation:spin 8s linear infinite;will-change:transform}
.shop-frame>img,.shop-frame>[data-video-slot]{position:absolute;inset:2px;width:calc(100% - 4px);height:calc(100% - 4px);border-radius:10px;overflow:hidden;object-fit:cover}
.shop-badge{position:absolute;right:8px;top:-24px;width:96px;height:96px;border-radius:50%;background:rgba(6,7,8,.9);border:1px solid var(--line-strong);animation:spin 18s linear infinite;will-change:transform}
.shop-badge svg{width:100%;height:100%}
.shop-badge text{font:500 9.5px var(--sans);letter-spacing:.32em;fill:var(--silver-hi)}
.shop-copy .lead{margin:24px 0 30px}
.shop-items{list-style:none;padding:0;margin:0 0 36px;border-top:1px solid var(--line)}
.shop-items li{display:grid;grid-template-columns:70px 1fr;column-gap:12px;padding:16px 0;border-bottom:1px solid var(--line);font:400 clamp(22px,2.2vw,28px)/1.1 var(--serif);color:var(--white);transition:padding .4s var(--ease-out),background-color .4s}
.shop-items li:hover{padding-left:12px;background:linear-gradient(90deg,rgba(164,107,255,.12),transparent)}
.shop-items span{grid-row:span 2;font:500 11px/2.4 var(--sans);letter-spacing:.2em;color:var(--mute)}
.shop-items small{font:400 14px/1.5 var(--sans);color:var(--mute);margin-top:4px}

/* World */
.world{position:relative;z-index:1;min-height:92vh;display:flex;align-items:center;overflow:hidden;isolation:isolate}
.world-media{position:absolute;inset:-12% 0;z-index:-1;will-change:transform}
.world-media>img,.world-media video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.world-media::after{content:"";position:absolute;inset:0;background:rgba(6,7,8,.45)}
.world::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,var(--ink) 0%,rgba(6,7,8,.55) 55%,rgba(6,7,8,.15) 100%),linear-gradient(180deg,var(--ink),transparent 22%,transparent 78%,var(--ink))}
.world-copy{max-width:calc(var(--max) + 2*var(--gutter));width:100%;margin:0 auto;padding:80px var(--gutter)}
.world-copy .lead{margin:24px 0 32px}

/* FAQ */
.faq-list{border-top:1px solid var(--line);max-width:900px}
.faq-list details{border-bottom:1px solid var(--line)}
.faq-list summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;gap:20px;padding:24px 0;font:400 clamp(20px,2vw,26px)/1.25 var(--serif);color:var(--white);transition:text-shadow .3s}
.faq-list summary:hover{text-shadow:0 0 24px rgba(159,184,255,.4)}
.faq-list summary::-webkit-details-marker{display:none}
.faq-list summary::after{content:"+";font-family:var(--sans);font-weight:300;color:var(--silver);transition:transform .4s var(--ease-out)}
.faq-list details[open] summary::after{transform:rotate(45deg)}
.faq-list p{color:var(--silver);max-width:62ch;padding-bottom:20px}
.faq-list a{color:var(--white)}

/* About */
.about{position:relative;z-index:1;max-width:calc(var(--max) + 2*var(--gutter));margin:0 auto;padding:0 var(--gutter) clamp(80px,10vw,140px);display:grid;gap:32px}
.about p{color:var(--silver);max-width:62ch}
.about strong{color:var(--white);font-weight:500}

/* Footer */
.footer{border-top:1px solid var(--line);padding:0 var(--gutter) 40px;max-width:calc(var(--max) + 2*var(--gutter));margin:0 auto;overflow:hidden}
.footer-big{font:400 clamp(64px,16vw,250px)/.95 var(--serif);letter-spacing:-.02em;background:var(--chrome);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;margin:40px 0 30px;white-space:nowrap}
.footer-logo{display:block;width:110px;margin-bottom:32px}
.footer-links{display:flex;flex-wrap:wrap;gap:12px 28px;margin-bottom:28px}
.footer-links a{font:500 12px/1.6 var(--sans);letter-spacing:.2em;text-transform:uppercase;text-decoration:none;color:var(--silver)}
.footer-links a:hover{color:var(--white)}
.disclosure{font-size:14px;color:var(--mute);max-width:70ch}
.disclosure strong{color:var(--silver);font-weight:500}
.copy{font-size:12px;color:var(--mute);letter-spacing:.14em;margin:24px 0 0}

/* Mobile-Dock */
.dock{position:fixed;left:0;right:0;bottom:0;z-index:55;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(6,7,8,.94);border-top:1px solid var(--line)}
.dock-btn{display:flex;align-items:center;justify-content:center;gap:8px;height:48px;border-radius:999px;font:500 13px/1 var(--sans);letter-spacing:.16em;text-transform:uppercase;text-decoration:none}
.dock-btn svg{width:20px;height:20px}
.dock-spotify{background:linear-gradient(180deg,#f6f7f9,#b9bdc2);color:#08090a;box-shadow:0 0 30px rgba(159,184,255,.25)}
.dock-shop{border:1px solid var(--line-strong);color:var(--white);background:linear-gradient(90deg,rgba(95,157,255,.14),rgba(164,107,255,.14))}

/* Dialog */
dialog{max-width:min(640px,calc(100vw - 32px));border:1px solid var(--line-strong);border-radius:10px;background:var(--char);color:var(--silver);padding:44px 32px 30px}
dialog::backdrop{background:rgba(0,0,0,.75);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
dialog h2{font-size:clamp(30px,4vw,44px);margin-bottom:22px}
.dialog-close{position:absolute;top:10px;right:12px;width:40px;height:40px;border:0;background:none;color:var(--white);font-size:28px;cursor:pointer}

/* Reveals */
.js .reveal{opacity:0;transform:translate3d(0,40px,0) scale(.98);transition:opacity 1.2s var(--ease-out),transform 1.2s var(--ease-out)}
.js .reveal.in{opacity:1;transform:none}

@media (max-width:899px) and (max-height:720px){
  .hero-sub{display:none}
  .hero-title{font-size:clamp(34px,10vw,48px)}
}
@media (max-width:380px){.hero-ctas .btn{font-size:11px;letter-spacing:.04em;padding:0 8px}.hero-ctas .btn svg{width:16px;height:16px}}

@media (min-width:700px){
  .listen{grid-template-columns:minmax(0,1fr) minmax(0,1.05fr)}
  .artists{grid-template-columns:repeat(3,minmax(0,1fr))}
  .about{grid-template-columns:1fr 1.2fr;align-items:end}
}
@media (min-width:900px){
  body{--dock-h:0px}
  .dock{display:none}
  .topnav{display:flex}
  .topbar-logo{opacity:0;transform:translateY(-6px);transition:opacity .4s,transform .4s var(--ease)}
  .topbar.is-solid .topbar-logo{opacity:1;transform:none}
  .hero{align-items:center}
  .hero-logo-wrap{display:block}
  .eyebrow{letter-spacing:.3em;font-size:11px}
  .hero-poster,.hero-video-slot video{object-position:72% 50%}
  .hero-shade{background:linear-gradient(90deg,rgba(6,7,8,.94) 0%,rgba(6,7,8,.7) 34%,rgba(6,7,8,.05) 62%),linear-gradient(180deg,rgba(6,7,8,.5) 0%,transparent 20%,transparent 75%,var(--ink) 100%)}
  .hero-inner{padding-top:120px;padding-bottom:120px}
  .hero-ctas{display:flex;gap:14px}
  .hero-ctas .btn{padding:0 28px;font-size:14px;letter-spacing:.14em}
  .hero-foot{display:flex;justify-content:space-between;position:absolute;left:0;right:0;bottom:0;padding:22px var(--gutter);font:500 11px/1 var(--sans);letter-spacing:.3em;text-transform:uppercase;color:var(--mute)}
  .hero-scroll::after{content:"";display:inline-block;width:1px;height:28px;margin-left:14px;vertical-align:middle;background:linear-gradient(var(--silver),transparent);transform-origin:top;animation:drip 2.2s var(--ease) infinite}
  .shop-grid{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr)}
  .artists .artist:nth-child(2){margin-top:90px}
  .clip{width:clamp(260px,24vw,360px)}
  /* Reel: vertikales Scrollen bewegt die Filmstrecke horizontal */
  .reel.is-pinned{height:var(--reel-h,300vh)}
  .reel.is-pinned .reel-sticky{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;justify-content:center;padding:70px 0 30px}
  .reel.is-pinned .reel-track{overflow:visible;scroll-snap-type:none;transform:translate3d(var(--tx,0px),0,0);will-change:transform}
  .reel.is-pinned .clip{width:auto;height:min(60vh,540px)}
}
@keyframes drip{0%{transform:scaleY(0)}50%{transform:scaleY(1)}100%{transform:scaleY(1);opacity:0}}

/* Handy / Touch: leichter Modus – nur Compositor-Animationen, keine großen Effektflächen */
@media (max-width:899px),(hover:none){
  .aurora,.cursor-glow,.grain,.hero-spot{display:none}
  .hero-media,.world-media{transform:none!important;will-change:auto}
  .hero-inner{transform:none!important;opacity:1!important}
  .world-media{inset:0}
  .cover-aura{filter:none;opacity:.35;transform:scale(1.04)}
  .marquee-row{animation:marq 40s linear infinite}
  .marquee-row+.marquee-row{animation-direction:reverse;animation-duration:46s}
  .shop-frame::before{animation-duration:14s}
  .js .reveal{transform:translate3d(0,24px,0)}
}
@keyframes marq{to{transform:translate3d(-50%,0,0)}}

/* ================= Effekte v3: Menü, Cursor, Venom, Nach oben, Milchglas ================= */

/* Menü-Button */
.menu-btn{display:inline-flex;align-items:center;gap:12px;height:40px;padding:0 16px;border-radius:999px;border:1px solid var(--line-strong);background:rgba(6,7,8,.6);color:var(--white);font:500 12px/1 var(--sans);letter-spacing:.18em;text-transform:uppercase;cursor:pointer;transition:border-color .3s,box-shadow .3s;position:relative;z-index:71}
.menu-btn:hover{border-color:var(--silver);box-shadow:0 0 30px rgba(159,184,255,.25)}
.menu-btn i{position:relative;width:18px;height:10px}
.menu-btn i::before,.menu-btn i::after{content:"";position:absolute;left:0;right:0;height:1.5px;background:currentColor;transition:transform .5s var(--ease-out),top .5s var(--ease-out)}
.menu-btn i::before{top:1px}.menu-btn i::after{top:8px}
.menu-open .menu-btn i::before{top:4.5px;transform:rotate(45deg)}
.menu-open .menu-btn i::after{top:4.5px;transform:rotate(-45deg)}
.topbar{z-index:72}
@media (max-width:520px){.menu-btn .menu-txt{display:none}.menu-btn{padding:0 12px}}

/* Mega-Menü */
.mega{position:fixed;inset:0;z-index:70;background:var(--ink);opacity:0;visibility:hidden;transition:opacity .5s var(--ease-out),visibility 0s linear .5s;overflow:auto}
.mega[hidden]{display:block}
.menu-open .mega{opacity:1;visibility:visible;transition:opacity .5s var(--ease-out)}
.mega::before{content:"";position:fixed;inset:0;pointer-events:none;background:radial-gradient(50% 60% at 80% 40%,rgba(95,157,255,.14),transparent 70%),radial-gradient(40% 50% at 10% 90%,rgba(164,107,255,.12),transparent 70%)}
.mega-inner{position:relative;min-height:100%;max-width:calc(var(--max) + 2*var(--gutter));margin:0 auto;padding:100px var(--gutter) 40px;display:grid;gap:40px;align-content:center}
.mega-nav{display:flex;flex-direction:column}
.mega-nav a{display:grid;grid-template-columns:44px 1fr;align-items:baseline;column-gap:14px;padding:14px 0;border-bottom:1px solid var(--line);text-decoration:none;color:var(--white);transform:translate3d(0,30px,0);opacity:0;transition:transform .8s var(--ease-out),opacity .8s var(--ease-out),color .3s}
.menu-open .mega-nav a{transform:none;opacity:1}
.menu-open .mega-nav a:nth-child(2){transition-delay:.06s}.menu-open .mega-nav a:nth-child(3){transition-delay:.12s}.menu-open .mega-nav a:nth-child(4){transition-delay:.18s}
.mega-nav small{font:500 12px/1 var(--sans);letter-spacing:.2em;color:var(--mute)}
.mega-nav span{font:400 clamp(44px,8vw,110px)/1 var(--serif);transition:transform .6s var(--ease-out),letter-spacing .6s var(--ease-out)}
.mega-nav em{grid-column:2;font:400 14px/1.4 var(--sans);font-style:normal;color:var(--mute);margin-top:6px;letter-spacing:.04em}
.mega-nav a:hover span,.mega-nav a:focus-visible span{transform:translateX(18px);font-style:italic;background:var(--chrome);background-size:220% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.mega-media{display:none}
.mega-foot{display:flex;flex-wrap:wrap;gap:12px 28px}
.mega-foot a{font:500 12px/1.6 var(--sans);letter-spacing:.2em;text-transform:uppercase;text-decoration:none;color:var(--silver)}
.mega-foot a:hover{color:var(--white)}
html.menu-open{overflow:hidden}
@media (min-width:900px){
  .mega-inner{grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);align-items:center}
  .mega-media{display:block;position:relative;aspect-ratio:4/5;border-radius:12px;overflow:hidden;box-shadow:0 40px 120px rgba(0,0,0,.7),0 0 0 1px var(--line);transform:translate3d(0,20px,0) scale(.97);opacity:0;transition:transform .9s var(--ease-out) .1s,opacity .9s var(--ease-out) .1s}
  .menu-open .mega-media{transform:none;opacity:1}
  .mega-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.08);transition:opacity .6s var(--ease-out),transform 1.2s var(--ease-out)}
  .mega-media img.on{opacity:1;transform:none}
  .mega-foot{grid-column:1/-1}
}

/* Milchglas-Navigation (nur Desktop) */
@media (min-width:900px) and (hover:hover){
  .topbar.is-solid{background:rgba(6,7,8,.5);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6)}
}

/* Nach oben */
.to-top{position:fixed;right:20px;bottom:calc(var(--dock-h) + 16px);z-index:56;width:52px;height:52px;border-radius:50%;border:1px solid var(--line-strong);background:rgba(6,7,8,.85);color:var(--white);display:grid;place-items:center;cursor:pointer;opacity:0;transform:translate3d(0,16px,0) scale(.9);pointer-events:none;transition:opacity .4s var(--ease-out),transform .4s var(--ease-out),border-color .3s,box-shadow .3s}
.to-top svg{width:20px;height:20px}
.to-top.show{opacity:1;transform:none;pointer-events:auto}
.to-top:hover{border-color:var(--silver);box-shadow:0 0 34px rgba(159,184,255,.35)}
@media (min-width:900px){.to-top{right:28px;bottom:28px}}

/* Eigener Cursor + Venom (nur Maus) */
.cur,.venom{display:none}
.fx-cursor .cur{display:block}
.fx-cursor .venom,.fx-venom .venom{display:block;position:fixed;left:0;top:0;pointer-events:none;z-index:79}
.fx-cursor,.fx-cursor a,.fx-cursor button,.fx-cursor summary,.fx-cursor [data-tilt]{cursor:none}
.fx-cursor iframe{cursor:auto}
.cur{position:fixed;left:0;top:0;z-index:80;pointer-events:none}
.cur-dot{position:fixed;left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 12px rgba(159,184,255,.9);will-change:transform}
.cur-ring{position:fixed;left:-20px;top:-20px;width:40px;height:40px;border-radius:50%;border:1px solid rgba(238,240,242,.55);display:grid;place-items:center;will-change:transform;transition:width .35s var(--ease-out),height .35s var(--ease-out),left .35s var(--ease-out),top .35s var(--ease-out),background-color .35s,border-color .35s}
.cur-label{font:600 10px/1 var(--sans);letter-spacing:.18em;text-transform:uppercase;color:#08090a;opacity:0;transition:opacity .25s}
.cur.hover .cur-ring{width:64px;height:64px;left:-32px;top:-32px;border-color:rgba(238,240,242,.9);background:rgba(238,240,242,.06)}
.cur.label .cur-ring{width:84px;height:84px;left:-42px;top:-42px;background:linear-gradient(180deg,#f6f7f9,#c3c7cc);border-color:transparent}
.cur.label .cur-label{opacity:1}
.cur.label .cur-dot{opacity:0}
.cur.down .cur-ring{transform-origin:center}
.cur.hidden{opacity:0}

.cur-ring{transition:width .35s var(--ease-out),height .35s var(--ease-out),left .35s var(--ease-out),top .35s var(--ease-out),background-color .35s,border-color .35s,opacity .3s}
.cur.venom-on .cur-ring{opacity:0}
.cur.venom-on .cur-dot{background:#fff;box-shadow:0 0 10px #fff,0 0 22px rgba(159,184,255,.8)}

/* Button, den die Venom-Masse gerade festhält */
.venom-held{box-shadow:0 0 0 1px rgba(238,240,242,.35) inset,0 0 0 1px rgba(159,184,255,.25),0 0 46px rgba(159,184,255,.4),0 0 90px rgba(164,107,255,.22)!important;transition:box-shadow .6s var(--ease-out)}

/* Teilen */
.share-btn{appearance:none;background:none;border:0;padding:0;font:500 12px/1.6 var(--sans);letter-spacing:.2em;text-transform:uppercase;color:var(--silver);cursor:pointer}
.share-btn:hover{color:var(--white)}
.toast{position:fixed;left:50%;bottom:calc(var(--dock-h) + 24px);z-index:90;transform:translate3d(-50%,20px,0);opacity:0;pointer-events:none;padding:14px 22px;border-radius:999px;background:linear-gradient(180deg,#f6f7f9,#c3c7cc);color:#08090a;font:500 13px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;box-shadow:0 20px 60px rgba(0,0,0,.5),0 0 40px rgba(159,184,255,.3);transition:opacity .4s var(--ease-out),transform .4s var(--ease-out)}
.toast.show{opacity:1;transform:translate3d(-50%,0,0)}

/* Spotify + Teilen als Hauptziele */
.dock-share{appearance:none;border:1px solid var(--line-strong);color:var(--white);background:linear-gradient(90deg,rgba(95,157,255,.16),rgba(164,107,255,.16));font:500 13px/1 var(--sans);letter-spacing:.16em;text-transform:uppercase;cursor:pointer}
.dock-btn svg{width:20px;height:20px}
button.btn{appearance:none;cursor:pointer;font-family:var(--sans)}
.btn-ghost svg{width:18px;height:18px}
.reel-cta{margin-top:22px}
.about .link-row{grid-column:1/-1;margin-top:8px}

/* ================= Intro: Logo, um das Venom immer schneller kreist ================= */
.intro{position:fixed;inset:0;z-index:78;display:grid;place-items:center;background:radial-gradient(60% 50% at 50% 50%,#101218 0%,#060708 70%);pointer-events:auto;cursor:pointer;
  animation:introAuto .8s var(--ease-out) 3.3s forwards} /* Sicherheitsnetz ohne JS: blendet sich selbst aus */
.intro.intro-js{animation:none}
.intro.intro-out{opacity:0;visibility:hidden;pointer-events:none;transform:scale(1.06);transition:opacity .9s var(--ease-out),transform 1.1s var(--ease-out),visibility 0s linear .9s}
.intro.intro-gone{display:none}
@keyframes introAuto{to{opacity:0;visibility:hidden}}
.intro-logo-wrap{position:relative;z-index:2;width:min(82vw,560px);margin-top:-6vh;animation:introLogo 2.4s var(--ease-out) .55s both}
.intro-logo{width:100%;height:auto}
.intro-shine{display:none}
@keyframes introLogo{0%{opacity:0;transform:scale(.86)}35%{opacity:1}100%{opacity:1;transform:scale(1)}}
html.intro-on{overflow:hidden}

/* Scheinwerfer im Hintergrund des Intros: nur das Licht, kein Auto */
.intro-lights{position:absolute;left:50%;top:66%;width:min(94vw,980px);height:0;transform:translateX(-50%);pointer-events:none}
.hl{position:absolute;top:0;width:24%;transform:translateY(-50%);opacity:0;animation:hlOn 1.25s steps(1,end) .15s forwards}
.hl-l{left:5%}
.hl-r{right:5%;transform:translateY(-50%) scaleX(-1)}
.hl-svg{display:block;width:100%;height:auto;overflow:visible}
.hl-lens{stroke:rgba(170,190,230,.22);stroke-width:1}
.hl-drl{fill:none;stroke:#f6f9ff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.hl-bloom{position:absolute;left:50%;top:50%;width:240%;height:520%;transform:translate(-50%,-50%);border-radius:50%;
  background:radial-gradient(closest-side,rgba(205,222,255,.34),rgba(120,150,230,.12) 45%,rgba(60,80,160,0) 72%)}
.hl-flare{position:absolute;left:-30%;right:-30%;top:0;height:2px;transform:translateY(-50%);opacity:0;
  background:linear-gradient(90deg,transparent,rgba(140,175,255,.0) 8%,rgba(150,185,255,.55) 30%,rgba(235,242,255,.9) 50%,rgba(150,185,255,.55) 70%,rgba(140,175,255,0) 92%,transparent);
  box-shadow:0 0 18px 2px rgba(120,160,255,.35);animation:flareOn 1.6s var(--ease-out) .55s forwards}
.hl-ground{position:absolute;left:0;right:0;top:10px;height:150px;opacity:0;
  background:radial-gradient(34% 42% at 17% 45%,rgba(190,210,255,.14),transparent 72%),radial-gradient(34% 42% at 83% 45%,rgba(190,210,255,.14),transparent 72%);
  -webkit-mask-image:linear-gradient(transparent,#000 35%,#000 60%,transparent);mask-image:linear-gradient(transparent,#000 35%,#000 60%,transparent);
  animation:flareOn 1.6s var(--ease-out) .6s forwards}
/* Einschalten: kurzes Flackern, dann volles Licht */
@keyframes hlOn{0%{opacity:0}10%{opacity:.85}16%{opacity:.08}26%{opacity:1}34%{opacity:.35}46%,100%{opacity:1}}
@keyframes flareOn{0%{opacity:0}40%{opacity:.9}100%{opacity:.55}}
@media (max-width:899px){.intro-lights{top:70%}.hl{width:30%}.hl-l{left:2%}.hl-r{right:2%}}

/* Lichtstreifen je Scheinwerfer (anamorph, läuft weich aus) */
.hl-streak{position:absolute;left:50%;top:46%;width:320%;height:2px;transform:translate(-50%,-50%);opacity:0;
  background:linear-gradient(90deg,transparent 0%,rgba(130,165,255,.0) 10%,rgba(150,185,255,.45) 38%,rgba(240,246,255,.95) 50%,rgba(150,185,255,.45) 62%,rgba(130,165,255,0) 90%,transparent 100%);
  box-shadow:0 0 14px 1px rgba(120,160,255,.3);animation:flareOn 1.6s var(--ease-out) .55s forwards}
.intro-lights .hl{filter:none}
````

### `eens-relaunch/src/site.js`

````javascript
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
````

### `eens-relaunch/worker/worker.js`

````javascript
// EENS ONE – Relaunch-Worker.
// Liefert Startseite, CSS/JS und Medien aus KV (Binding MEDIA). Alles andere
// (Impressum, Datenschutz, Fonts, Inner-Circle-API, Sitemap …) geht unverändert
// an den bestehenden Live-Worker (Service-Binding LEGACY → eens-next).
// PREVIEW = "1" setzt noindex auf alle Antworten.

const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8",
  webp: "image/webp", avif: "image/avif", png: "image/png", jpg: "image/jpeg",
  mp4: "video/mp4", webm: "video/webm", txt: "text/plain; charset=utf-8",
};
const CSP = [
  "default-src 'self'",
  "img-src 'self' data:",
  "media-src 'self'",
  "font-src 'self'",
  "style-src 'self'",
  "script-src 'self'",
  "frame-src https://open.spotify.com",
  "connect-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");
const BASE = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "SAMEORIGIN",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};
const CAMPAIGN = /^\/c\/(tiktok|instagram|youtube|spotify|kooperation|qr)\/[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?\/?$/;

function headers(env, extra) {
  const h = new Headers({ ...BASE, ...extra });
  if (env.PREVIEW === "1") h.set("x-robots-tag", "noindex, nofollow");
  return h;
}

async function upload(req, env, key) {
  // Schreibzugang nur mit Token (Worker-Secret UPLOAD_TOKEN). Ohne Secret ist der Endpunkt aus.
  if (!env.UPLOAD_TOKEN || req.headers.get("x-upload-token") !== env.UPLOAD_TOKEN) return new Response("forbidden", { status: 403 });
  if (!/^(site|media)\/[a-z0-9._-]+$/.test(key)) return new Response("bad key", { status: 400 });
  const body = await req.arrayBuffer();
  await env.MEDIA.put(key, body, { metadata: { size: body.byteLength } });
  return new Response(JSON.stringify({ key, size: body.byteLength }), { headers: { "content-type": "application/json" } });
}

async function serveFile(req, env, key, cacheControl) {
  const ext = key.split(".").pop();
  const { value, metadata } = await env.MEDIA.getWithMetadata(key, { type: "arrayBuffer", cacheTtl: 300 });
  if (!value) return null;
  const size = value.byteLength;
  const h = headers(env, { "content-type": TYPES[ext] || "application/octet-stream", "cache-control": cacheControl, "accept-ranges": "bytes" });
  const range = req.headers.get("range");
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range);
  if (m) {
    let start = m[1] === "" ? size - Number(m[2]) : Number(m[1]);
    let end = m[1] !== "" && m[2] !== "" ? Number(m[2]) : size - 1;
    if (isNaN(start) || start < 0 || start >= size || end < start) {
      h.set("content-range", `bytes */${size}`);
      return new Response(null, { status: 416, headers: h });
    }
    end = Math.min(end, size - 1);
    h.set("content-range", `bytes ${start}-${end}/${size}`);
    h.set("content-length", String(end - start + 1));
    return new Response(req.method === "HEAD" ? null : value.slice(start, end + 1), { status: 206, headers: h });
  }
  h.set("content-length", String(size));
  return new Response(req.method === "HEAD" ? null : value, { status: 200, headers: h });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname;

    if (req.method === "PUT" && p.startsWith("/__upload/")) return upload(req, env, p.slice(10));

    if (req.method === "GET" || req.method === "HEAD") {
      if (env.PREVIEW === "1" && p === "/robots.txt")
        return new Response("User-agent: *\nDisallow: /\n", { headers: headers(env, { "content-type": TYPES.txt }) });

      const campaign = CAMPAIGN.test(p);
      if (p === "/" || campaign) {
        const html = await env.MEDIA.get("site/index.html", { cacheTtl: 60 });
        if (!html) return new Response("deploy error", { status: 503 });
        const out = campaign ? html.replace("<head>", '<head><base href="/">') : html;
        const h = headers(env, { "content-type": TYPES.html, "cache-control": "no-cache", "content-security-policy": CSP });
        if (campaign) h.set("x-robots-tag", "noindex, follow");
        return new Response(req.method === "HEAD" ? null : out, { headers: h });
      }
      const am = /^\/assets\/(site(?:\.[a-f0-9]{10})?\.(?:css|js))$/.exec(p);
      if (am) {
        // site.<version>.css/js ist unveränderlich; die unversionierte Datei nur kurz cachen
        const versioned = am[1].split(".").length > 2;
        const r = await serveFile(req, env, "site/" + am[1], versioned ? "public, max-age=31536000, immutable" : "public, max-age=300");
        if (r) return r;
      }
      if (p.startsWith("/media/") && /^[a-z0-9._-]+$/.test(p.slice(7))) {
        const r = await serveFile(req, env, "media/" + p.slice(7), "public, max-age=31536000, immutable");
        return r || new Response("not found", { status: 404, headers: headers(env, {}) });
      }
    }

    // Alles andere: bestehender Live-Worker (Impressum, Datenschutz, Fonts, API, Sitemap …)
    const res = await env.LEGACY.fetch(req);
    if (env.PREVIEW !== "1") return res;
    const h = new Headers(res.headers);
    h.set("x-robots-tag", "noindex, nofollow");
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  },
};
````

### `eens-relaunch/scripts/build-site.sh`

````bash
#!/usr/bin/env bash
# Setzt Version + Shop-URL in die Seite ein und legt das Ergebnis nach dist/site.
set -euo pipefail
cd "$(dirname "$0")/.."
SHOP_URL="${SHOP_URL:-https://shop.eensmusic.com/?utm_source=eensmusic.com&utm_medium=website}"
V="$(cat src/index.html src/site.css src/site.js | sha256sum | cut -c1-10)"
mkdir -p dist/site
rm -f dist/site/site.*
sed -e "s|/assets/site.css?v=__V__|/assets/site.$V.css|g" -e "s|/assets/site.js?v=__V__|/assets/site.$V.js|g" -e "s|__SHOP__|${SHOP_URL//&/\\&amp;}|g" src/index.html > dist/site/index.html
cp src/site.css "dist/site/site.$V.css"; cp src/site.js "dist/site/site.$V.js"
echo "version $V"
````

### `eens-relaunch/scripts/build-media.sh`

````bash
#!/usr/bin/env bash
# Baut alle Videos (WebM + MP4, stumm, Loop), Poster und Bilder für den EENS-Relaunch.
# Aufruf: scripts/build-media.sh <ordner-mit-quellen>
# Quellen (aus Google Drive, Dateinamen lokal):
#   lafamilia.mp4  = EENS_La_Familia_60s_WEB.mp4
#   tradeitall.mp4 = EENS_Trade_It_All_Weblogo.mp4
#   nado.mp4       = NADO_ALL_IN_40S_V12_CAR_OPEN_EENS_FINAL.mp4
#   lara.mp4       = 2026-11-08_..._LARA_Immer_Leiser_LIPSYNC_SAFE_MOBIL_FINAL.mp4
#   k19922.mp4, k19943.mov = Kling-Clips 19922 / 19943
#   assets/        = Bilder aus eensmusic.com/maison-20261029/
set -euo pipefail
SRC="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="$HERE/../dist/media"; mkdir -p "$OUT"
rm -f "$OUT"/*

# Kino-Grading in Farbe: etwas mehr Kontrast, kühle Schatten, Lichter bleiben warm
COLOR="eq=contrast=1.10:brightness=-0.02:saturation=1.05:gamma=0.97,colorbalance=rs=-0.04:gs=0.0:bs=0.07:rh=0.02:bh=-0.02"

enc() { # enc <name> <input-args...> -- <filtergraph>
  local name="$1"; shift; local fc="${!#}"; local args=("${@:1:$#-1}")
  ffmpeg -v error -y "${args[@]}" -filter_complex "$fc" -map "[v]" -an \
    -c:v libx264 -profile:v high -preset slow -crf "${CRF_MP4:-24}" -maxrate "${MAXRATE:-1800k}" -bufsize 4000k -movflags +faststart "$OUT/$name.mp4"
  ffmpeg -v error -y "${args[@]}" -filter_complex "$fc" -map "[v]" -an \
    -c:v libvpx-vp9 -b:v 0 -crf "${CRF_WEBM:-34}" -row-mt 1 -deadline good -cpu-used 2 "$OUT/$name.webm"
}
poster() { # poster <name> <video> <sekunde>
  ffmpeg -v error -y -ss "$3" -i "$OUT/$2.mp4" -frames:v 1 "$OUT/_$1.png"
}

# 1) Hero (Desktop 16:9): unscharfer Hintergrund + scharfes Hochformat-Panel mit weichen Kanten. 4.2–16.9 s.
HERO="[0:v]trim=start=4.2:end=16.9,setpts=PTS-STARTPTS,fps=24,${COLOR},split[a][b];\
[a]scale=1280:-2,crop=1280:720,gblur=sigma=24,eq=brightness=-0.22:saturation=0.9[bg];\
[b]scale=-2:720,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*clip(min(X,W-1-X)/90,0,1)'[fg];\
[bg][fg]overlay=x=800:y=0:format=auto,vignette=angle=PI/4.2,fade=t=in:st=0:d=0.5,fade=t=out:st=12.2:d=0.5,format=yuv420p[v]"
CRF_MP4=22 MAXRATE=3000k CRF_WEBM=32 enc hero-lafamilia -i "$SRC/lafamilia.mp4" "$HERO"
poster hero-poster hero-lafamilia 10.8
ffmpeg -v error -y -ss 15 -i "$SRC/lafamilia.mp4" -frames:v 1 -vf "${COLOR},vignette=angle=PI/4.5" "$OUT/_hero-poster-mobile.png"

# 2) Reel-Clips: einheitlich 2:3 (480x720), eingebrannte Logos unten weggeschnitten
R="scale=480:720,${COLOR},vignette=angle=PI/5,format=yuv420p"
reel() { # reel <name> <filtergraph-bis-[c]> <inputs...>
  local name="$1" fc="$2"; shift 2
  enc "$name" "$@" "${fc};[c]${R}[v]"
}
# La Familia: Flagge + Crew (14–19 s)
reel reel-familia "[0:v]trim=13.6:19.2,setpts=PTS-STARTPTS,fps=24,crop=512:768:0:18[c]" -i "$SRC/lafamilia.mp4"
# Trade It All: Auto im Regen → Nado bei Nacht
reel reel-trade "[0:v]trim=13.0:17.6,setpts=PTS-STARTPTS,fps=24,crop=666:1000:27:120[c]" -i "$SRC/tradeitall.mp4"
# Nado ALL IN: Club (Rot/Gelb) + rote Neon-Tür + blauer Gang
reel reel-club "[0:v]trim=2.1:4.9,setpts=PTS-STARTPTS[x];[0:v]trim=31.0:33.9,setpts=PTS-STARTPTS[y];[x][y]concat=n=2:v=1,fps=24,crop=720:1080:0:0[c]" -i "$SRC/nado.mp4"
# Nado Skyline bei Nacht
reel reel-skyline "[0:v]trim=17.0:19.9,setpts=PTS-STARTPTS[x];[0:v]trim=11.0:12.9,setpts=PTS-STARTPTS[y];[x][y]concat=n=2:v=1,fps=24,crop=720:1080:0:0[c]" -i "$SRC/nado.mp4"
# Lara: Skyline-Rücken + Flügel unter Kronleuchtern
reel reel-lara "[0:v]trim=12.5:16.3,setpts=PTS-STARTPTS[x];[0:v]trim=51.5:55.0,setpts=PTS-STARTPTS[y];[x][y]concat=n=2:v=1,fps=24,crop=720:1080:0:0[c]" -i "$SRC/lara.mp4"
# Villa bei Nacht (Kling 19922)
reel reel-villa "[0:v]trim=0:5.5,setpts=PTS-STARTPTS,fps=24,crop=720:1080:0:40[c]" -i "$SRC/k19922.mp4"
# Maske in Zeitlupe (Kling 19943)
reel reel-mask "[0:v]trim=2.9:4.9,setpts=2*(PTS-STARTPTS),fps=24,crop=440:660:420:20[c]" -i "$SRC/k19943.mov"
# Shop: Hoodie „EENS La Familia“ von hinten (27.6–31.2 s)
reel reel-hoodie "[0:v]trim=27.6:31.2,setpts=PTS-STARTPTS,fps=24,crop=512:768:0:18[c]" -i "$SRC/lafamilia.mp4"

for n in familia trade club skyline lara villa mask hoodie; do poster "reel-$n" "reel-$n" 1.2; done

python3 -I "$HERE/build-images.py" "$SRC" "$OUT"
rm -f "$OUT"/_*.png
du -ch "$OUT"/*.mp4 | tail -1; du -ch "$OUT"/*.webm | tail -1
ls -la "$OUT"
````

### `eens-relaunch/scripts/build-images.py`

````python
"""Erzeugt optimierte WebP-Bilder (Logo, Poster, Cover, Portraits) mit festen Maßen."""
import sys, os, glob
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
A = os.path.join(src, "assets")

def save(im, name, w, q=72):
    im = im.copy()
    if im.width > w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(os.path.join(out, name), "WEBP", quality=q, method=6)
    print(name, im.size, os.path.getsize(os.path.join(out, name)))

logo = Image.open(os.path.join(A, "eens-silver-original-20261104.png")).convert("RGBA")
logo = logo.crop(logo.getbbox())
save(logo, "logo-1200.webp", 1200, 82)
save(logo, "logo-480.webp", 480, 82)
save(logo, "logo-2000.webp", 2000, 92)  # gestochen scharfes Logo fürs Intro

save(Image.open(os.path.join(out, "_hero-poster.png")).convert("RGB"), "hero-poster.webp", 1280, 72)
save(Image.open(os.path.join(out, "_hero-poster-mobile.png")).convert("RGB"), "hero-poster-mobile.webp", 512, 72)
for p in sorted(glob.glob(os.path.join(out, "_reel-*.png"))):
    n = os.path.basename(p)[1:-4]
    save(Image.open(p).convert("RGB"), n + ".webp", 480, 72)

save(Image.open(os.path.join(A, "ein-platz-bleibt-frei.png")).convert("RGB"), "cover-ein-platz-bleibt-frei.webp", 900, 76)
for n in ["eens", "nado", "lara"]:
    save(Image.open(os.path.join(A, n + ".webp")).convert("RGB"), f"artist-{n}.webp", 720, 72)
save(Image.open(os.path.join(A, "inner.webp")).convert("RGB"), "inner.webp", 1050, 70)

# Vorschaubild zum Teilen (WhatsApp, iMessage, Social): 1200x630, Schiff-Motiv + silbernes Logo
from PIL import ImageFilter, ImageDraw
hp = Image.open(os.path.join(out, "hero-poster.webp")).convert("RGB")
og = hp.resize((1200, 675), Image.LANCZOS).crop((0, 22, 1200, 652))
shade = Image.new("L", og.size, 0); d = ImageDraw.Draw(shade)
for x in range(og.width):
    d.line([(x, 0), (x, og.height)], fill=int(max(0, 215 - x * 0.34)))
og = Image.composite(Image.new("RGB", og.size, (6, 7, 8)), og, shade)
lg = logo.copy(); lg.thumbnail((380, 380), Image.LANCZOS)
og.paste(lg, (90, (og.height - lg.height) // 2), lg)
og.save(os.path.join(out, "og-eens.jpg"), "JPEG", quality=86, optimize=True, progressive=True)
print("og-eens.jpg", og.size, os.path.getsize(os.path.join(out, "og-eens.jpg")))
````

### `eens-relaunch/scripts/build-handoff.py`

````python
"""Erzeugt handoff/HANDOFF_CHATGPT.md: Beschreibung + jede Code-Datei vollständig.
Aufruf (im Ordner eens-relaunch): python3 scripts/build-handoff.py
"""
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = [
    ("src/index.html", "html"),
    ("src/site.css", "css"),
    ("src/site.js", "javascript"),
    ("worker/worker.js", "javascript"),
    ("scripts/build-site.sh", "bash"),
    ("scripts/build-media.sh", "bash"),
    ("scripts/build-images.py", "python"),
    ("scripts/build-handoff.py", "python"),
    ("README.md", "markdown"),
]


def git(*args):
    try:
        return subprocess.check_output(["git", "-C", ROOT] + list(args), text=True).strip()
    except Exception:
        return "?"


out = [open(os.path.join(ROOT, "handoff", "HANDOFF_TEXT.md"), encoding="utf-8").read().rstrip(), ""]
out.append("Commit: `%s` · Branch: `%s`" % (git("rev-parse", "--short", "HEAD"), git("rev-parse", "--abbrev-ref", "HEAD")))
out.append("")
out.append("Inhalt dieses Abschnitts:")
for path, _ in FILES:
    n = sum(1 for _ in open(os.path.join(ROOT, path), encoding="utf-8"))
    out.append("- `eens-relaunch/%s` (%d Zeilen)" % (path, n))
out.append("")
for path, lang in FILES:
    src = open(os.path.join(ROOT, path), encoding="utf-8").read()
    out.append("### `eens-relaunch/%s`" % path)
    out.append("")
    out.append("````" + lang)
    out.append(src.rstrip("\n"))
    out.append("````")
    out.append("")
dst = os.path.join(ROOT, "handoff", "HANDOFF_CHATGPT.md")
open(dst, "w", encoding="utf-8").write("\n".join(out) + "\n")
print(dst, os.path.getsize(dst), "Bytes")
````

### `eens-relaunch/README.md`

````markdown
# EENS ONE – Relaunch eensmusic.com

Dunkler, cineastischer One-Pager für EENS ONE (Label für Deutschrap, Hip-Hop & R&B; KI-generierte Acts EENS, Nado, Lara).
Hauptziele: **Spotify-Klicks** und **Teilen**. Shop ist Nebensache.

**Vollständige Übergabe (Architektur, Deploy, Regeln, offene Punkte + gesamter Code):** `handoff/HANDOFF_CHATGPT.md`
(neu erzeugen mit `python3 scripts/build-handoff.py`).

## Aufbau
- `src/` – `index.html`, `site.css`, `site.js` (Platzhalter `__V__` = Version, `__SHOP__` = Shop-URL)
- `worker/worker.js` – Cloudflare Worker. Liefert `/`, `/c/...`, `/assets/site.<v>.css|js`, `/media/*` aus KV (`MEDIA`);
  alles andere (Impressum, Datenschutz, Fonts, Inner-Circle-API, Sitemap) geht unverändert an `eens-next` (`LEGACY`).
- `scripts/build-media.sh <quellordner>` – rendert Videos (WebM + MP4, stumm, Loop), Poster und Bilder nach `dist/media`.
- `scripts/build-site.sh` – setzt Version und Shop-URL ein → `dist/site`.

## Betrieb
- **Live:** Worker `eens-relaunch` auf eensmusic.com (seit 18.11.2026).
- **Vorschau:** Worker `eens-relaunch-preview` → https://eens-relaunch-preview.nader-pahlavikhah.workers.dev (noindex).
  Achtung: Vorschau und Live lesen denselben KV-Namespace (`eens-next-video-assets`) – Uploads sind sofort live.
- **Rückfall:** In Cloudflare unter Workers → Domains `eensmusic.com` wieder auf `eens-next` stellen. `eens-next` ist unverändert.
- **Upload:** Der Upload-Endpunkt `/__upload/…` ist nur aktiv, wenn der Vorschau-Worker ein Secret `UPLOAD_TOKEN` hat (derzeit entfernt).
- CSS/JS liegen versioniert unter `/assets/site.<version>.css|js` (unveränderlich gecacht).

## Regeln (nicht kaputt machen)
- Spotify-Player nur nach Klick (Zwei-Klick), sonst direkte Links.
- Fonts selbst gehostet (`/fonts/…`), keine Google Fonts, keine Tracker, keine externen Skripte.
- Impressum, Datenschutz, KI-Transparenz erreichbar; KI-Hinweis: EENS, Nado und Lara sind KI-generiert, keine echten Menschen.
- Logo nur silbern, niemals Gold. Texte nüchtern, nicht kitschig.
- Hero-Video nur Desktop (Handy: Standbild). Videos laufen auch bei „Bewegung reduzieren“ (Wunsch des Labels); nicht im Datensparmodus.
- Lighthouse Mobil ≥ 85, CLS 0, Spotify + Teilen auf dem Handy ohne Scrollen sichtbar.
````

