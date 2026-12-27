"""Bundles index.html + styles.css + all JS files into one offline HTML file for iPhone."""
import pathlib
import urllib.parse

d = pathlib.Path(__file__).resolve().parent
html = (d / "index.html").read_text(encoding="utf-8")
css = (d / "styles.css").read_text(encoding="utf-8")
icon = (d / "icon.svg").read_text(encoding="utf-8")
icon_uri = "data:image/svg+xml;utf8," + urllib.parse.quote(icon)

html = html.replace('<link rel="manifest" href="manifest.json" />', "")
html = html.replace(
    '<link rel="apple-touch-icon" href="icon.svg" />',
    f'<link rel="apple-touch-icon" href="{icon_uri}" />',
)
html = html.replace(
    '<link rel="stylesheet" href="styles.css?v=6" />',
    f"<style>\n{css}\n</style>",
)

scripts = [
    ("pieces.js", '<script src="pieces.js"></script>'),
    ("sound.js", '<script src="sound.js"></script>'),
    ("chess-core.js", '<script src="chess-core.js"></script>'),
    ("engine.js", '<script src="engine.js"></script>'),
    ("bots.js", '<script src="bots.js"></script>'),
    ("app.js", '<script src="app.js?v=6"></script>'),
]
for name, tag in scripts:
    assert tag in html, f"Missing script tag: {tag}"
    js = (d / name).read_text(encoding="utf-8")
    html = html.replace(tag, f"<script>\n{js}\n</script>")

out = d / "chess-offline.html"
out.write_text(html, encoding="utf-8")
print(f"Built {out.name}: {out.stat().st_size:,} bytes")
