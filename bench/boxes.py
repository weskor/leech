"""Compares where every element ends up with Chromium, on the ten pages and those in bench/more.

    python3 bench/boxes.py [--only 08] [--all]
    python3 bench/boxes.py --page FILE.html 1200 900 [--all]

Runs `./leech inspect` and headless Chromium, both with the fonts in bench/fonts, and prints the boxes
that are more than half a pixel off; `--all` lists every one. Needs `chromium` on the PATH, or its path
in $CHROMIUM. Elements inside an SVG are left out, and so are those in
something scaled or rotated, as Chromium's boxes take that in and ours do not.
"""
import base64, html, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHROMIUM = os.environ.get("CHROMIUM", "chromium")
FONTS = [("Inter", 400, "Inter-Regular.otf"), ("Inter", 500, "Inter-Medium.otf"), ("Inter", 600, "Inter-SemiBold.otf"), ("Inter", 700, "Inter-Bold.otf"), ("Inter", 800, "Inter-ExtraBold.otf"), ("DejaVu Sans Mono", 400, "DejaVuSansMono.ttf")]
# In the head, so that no `:last-child` changes. Each face is loaded by hand, as unused weights stay out otherwise.
SCRIPT = """<script>addEventListener('load', async () => {
  for (const [name, weight, data] of FACES) document.fonts.add(await new FontFace(name, `url(data:font/otf;base64,${data})`, {weight: String(weight)}).load());
  await document.fonts.ready;
  const out = [];
  for (const e of document.querySelectorAll('html, body, body *')) {
    if (e.ownerSVGElement) continue;
    const r = e.getBoundingClientRect(), turned = p => { const s = getComputedStyle(p); return s.transform + s.scale + s.rotate != 'nonenonenone' || (p.parentElement && turned(p.parentElement)) };
    out.push({tag: e.tagName.toLowerCase(), box: [r.x, r.y, r.width, r.height], turned: !!turned(e)});
  }
  const p = document.createElement('pre'); p.id = 'boxes'; p.textContent = JSON.stringify({w: innerWidth, h: innerHeight, out});
  document.body.append(p);
})</script>"""

def chromium(name, src, w, h):
    faces = json.dumps([[n, k, base64.b64encode((HERE / "fonts" / f).read_bytes()).decode()] for n, k, f in FONTS])
    page = src.read_text().replace("</head>", SCRIPT.replace("FACES", faces) + "</head>", 1)
    # The page moves to a folder of its own, but its pictures stay where they are.
    page = page.replace("<head>", f'<head><base href="{src.resolve().parent.as_uri()}/">', 1)
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "page.html").write_text(page)
        # The window size counts the browser's own bars, which take 87 pixels of height.
        got = subprocess.run([CHROMIUM, "--headless", "--no-first-run", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={tmp}/profile", f"--window-size={w},{h + 87}", "--virtual-time-budget=5000", "--dump-dom", f"file://{tmp}/page.html"], capture_output=True, text=True, timeout=60)
    at = re.search(r'<pre id="boxes">(.*?)</pre>', got.stdout, re.S)
    if not at: sys.exit(f"{name}: Chromium gave no boxes: {got.stderr[-300:]}")
    data = json.loads(html.unescape(at[1]))
    if (data["w"], data["h"]) != (w, h): print(f"{name}: Chromium's window is {data['w']} x {data['h']}, not {w} x {h}")
    return data["out"]

def page(job):
    name, src, w, h = job
    theirs = chromium(name, src, w, h)
    got = subprocess.run([str(HERE.parent / "leech"), "inspect", str(src), str(w), str(h), str(HERE / "fonts")], capture_output=True, text=True)
    if got.returncode: return name, [], 0, 0, f"leech failed: {got.stderr[-300:]}"
    ours = json.loads(got.stdout)
    mine = {b["node"]: b for b in ours["boxes"]}
    # `leech style` lists every element, so it lines the two trees up.
    listed = json.loads(subprocess.run([str(HERE.parent / "leech"), "style", str(src), str(w), str(h)], capture_output=True, text=True).stdout)["elements"]
    skip, order, inside = {"head", "title", "style", "script", "meta", "link"}, [], {"rect", "path", "g", "circle", "line", "defs", "polyline", "polygon", "ellipse", "lineargradient", "radialgradient", "stop", "use", "symbol", "text", "tspan"}
    for e in listed:
        if e["tag"] not in skip | inside: order.append(e)
    if [e["tag"] for e in order] != [e["tag"] for e in theirs]: return name, [], 0, 0, "the trees differ"
    off, turned = [], 0
    for a, b in zip(order, theirs):
        box = mine.get(a["node"], {"box": [0, 0, 0, 0]})["box"]
        if b["turned"]: turned += 1; continue
        if any(abs(x - y) > 0.5 for x, y in zip(box, b["box"])): off.append((a, box, [round(v, 2) for v in b["box"]]))
    return name, off, len(order), turned, ""

def main():
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else ""
    jobs = [(n, HERE / f"pages/{n}.html", *s) for n, s in json.loads((HERE / "pages/meta.json").read_text()).items() if n.startswith(only)]
    # Pages of our own, for what the ten leave out; they have no reference picture.
    jobs += [(p.stem, p, 900, 1600) for p in sorted((HERE / "more").glob("*.html")) if p.stem.startswith(only)]
    if "--page" in sys.argv:
        file, w, h = sys.argv[sys.argv.index("--page") + 1:][:3]
        jobs = [(Path(file).stem, Path(file), int(w), int(h))]
    bad = 0
    with ThreadPoolExecutor(4) as pool:
        for name, off, count, turned, err in pool.map(page, jobs):
            bad += len(off) + bool(err)
            print(f"{name:14}{err or f'{count:5} boxes{len(off):6} off'}{f', {turned} in something scaled or rotated not compared' if turned else ''}")
            for a, x, y in off if "--all" in sys.argv else off[:4]: print(f"    {a['tag']}:{a['line']}  {x}, Chromium {y}")
    sys.exit(bad > 0)

main()
