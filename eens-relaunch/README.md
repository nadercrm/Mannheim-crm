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
