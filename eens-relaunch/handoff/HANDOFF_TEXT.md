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
