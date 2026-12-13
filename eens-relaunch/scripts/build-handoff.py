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
