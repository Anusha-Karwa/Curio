#!/usr/bin/env python3
"""Assemble Curio's single-file app from src/.

Writes:
  index.html          standalone page for Vercel / any static host
  dist/artifact.html  body-only version for publishing as a claude.ai artifact
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
# Order matters: later files use globals defined by earlier ones; app3b.js boots the app.
ORDER = ["data.js", "lessons.js", "app1.js", "gen.js", "app5.js", "games.js", "rewards.js",
         "app2a.js", "app2b.js", "app4.js", "app6.js", "app3.js", "audit.js", "qa.js",
         "casestudy.js", "app3b.js"]

head = (SRC / "head.html").read_text()
js = "\n".join((SRC / f).read_text() for f in ORDER)
body = f"{head}<script>\n{js}\n</script>\n"

(ROOT / "dist").mkdir(exist_ok=True)
(ROOT / "dist" / "artifact.html").write_text(body)

cut = body.index("</style>") + len("</style>")
page = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Curio: an adaptive learning companion with a learner model, misconception detection, an AI engine audit and a doubt-desk QA pipeline.">
<style>:root{{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}}body{{margin:0}}img{{max-width:100%}}</style>
{body[:cut]}
</head><body>
{body[cut:]}
</body></html>
"""
(ROOT / "index.html").write_text(page)
print(f"Built index.html ({len(page)//1024} KB) and dist/artifact.html")
