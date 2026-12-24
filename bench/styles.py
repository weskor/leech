"""Compares every element's computed style with Chromium's on the ten pages.

    python3 bench/styles.py [--only 08] [--all]

Runs `./leech style` and headless Chromium and prints the values that differ, grouped; `--all` lists
every element. Needs `chromium` on the PATH, or its path in $CHROMIUM. Left out: used values that need
layout (width, height, margins of `auto`, grid tracks), and elements waiting on a container's size.
"""
import html, json, os, re, subprocess, sys, tempfile
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHROMIUM = os.environ.get("CHROMIUM", "chromium")
SKIP = {"width", "height", "top", "right", "bottom", "left", "grid-template-columns", "grid-template-rows"}

# Reads each style and turns every colour in it into sRGB by painting it.
SCRIPT = """<script>addEventListener('load', () => {
  const cx = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
  const rgb = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]} ${d[1]} ${d[2]} / ${d[3] / 255})`; };
  const out = [];
  for (const e of document.querySelectorAll('html, body, body *')) {
    const s = getComputedStyle(e), o = {};
    for (const n of NAMES) o[n] = s.getPropertyValue(n).replace(/(rgba?|oklch|oklab|lab|lch|color|hsla?)\\([^()]*\\)/g, rgb);
    out.push({tag: e.tagName.toLowerCase(), style: o});
  }
  const p = document.createElement('pre'); p.id = 'styles'; p.textContent = JSON.stringify({w: innerWidth, h: innerHeight, out});
  document.body.append(p);
})</script>"""

def chromium(name, w, h, names):
    page = (HERE / f"pages/{name}.html").read_text().replace("</head>", SCRIPT.replace("NAMES", json.dumps(names)) + "</head>", 1)
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "page.html").write_text(page)
        # The window size counts the browser's own bars, which take 87 pixels of height.
        got = subprocess.run([CHROMIUM, "--headless", "--no-first-run", "--disable-gpu", f"--user-data-dir={tmp}/profile", f"--window-size={w},{h + 87}", "--dump-dom", f"file://{tmp}/page.html"], capture_output=True, text=True, timeout=60)
    at = re.search(r'<pre id="styles">(.*?)</pre>', got.stdout, re.S)
    if not at: sys.exit(f"{name}: Chromium gave no styles: {got.stderr[-300:]}")
    data = json.loads(html.unescape(at[1]))
    if (data["w"], data["h"]) != (w, h): print(f"{name}: Chromium's window is {data['w']} x {data['h']}, not {w} x {h}")
    return data["out"]

NUM = r"-?\d+(?:\.\d+)?(?:e[-+]?\d+)?"
COLOR = re.compile(rf"rgb\(({NUM}) ({NUM}) ({NUM}) / ({NUM})\)")

def same(name, a, b):
    if a == b: return True
    ca, cb = [[[float(x) for x in m] for m in COLOR.findall(s)] for s in (a, b)]
    if len(ca) != len(cb): return False
    for x, y in zip(ca, cb):
        # Chromium's pixel holds 8 bits after multiplying by alpha, so thin colours are coarse.
        if abs(x[3] - y[3]) > 0.004 or any(abs(p - q) * max(x[3], y[3]) > 1.1 for p, q in zip(x[:3], y[:3])): return False
    a, b = COLOR.sub("", a), COLOR.sub("", b)
    if name.endswith("image"):
        # Chromium leaves out what is the default, and names the straight directions.
        for word, deg in (("to right,", "90deg,"), ("to left,", "270deg,"), ("to top,", "0deg,")): b = b.replace(word, deg)
        if " in " not in b: a = re.sub(r" in (srgb|oklab)\b", "", a)
        a, b = [re.sub(r"180deg|ellipse farthest-corner at 50% 50%|from 0deg at 50% 50%|[,\s]", " ", s).replace(" 0px", " 0%").split() for s in (a, b)]
    else:
        if re.sub(NUM, "#", a) != re.sub(NUM, "#", b): return False
        a, b = re.findall(NUM, a), re.findall(NUM, b)
        return all(abs(float(x) - float(y)) < 0.02 for x, y in zip(a, b))
    return a == b

SAME = {
    "min-width": {"0px": "auto"}, "min-height": {"0px": "auto"}, "row-gap": {"normal": "0px"}, "column-gap": {"normal": "0px"},
    "grid-auto-rows": {"auto": "none"},
    **{n: {"flow-start": "flex-start", "flow-end": "flex-end"} for n in ("align-items", "align-self", "align-content", "justify-items", "justify-self", "justify-content")},
}

# Chromium changes the style of controls it draws itself. Ours are drawn from the values as written.
EDGES = [f"border-{s}-style" for s in ("top", "right", "bottom", "left")] + [f"border-{y}-{x}-radius" for y in ("top", "bottom") for x in ("left", "right")]
NATIVE = {"select": {"line-height"}, "input": set(EDGES), "option": {"line-height", "min-width", "min-height", "white-space", "align-items", "row-gap", "column-gap"}}

def tidy(name, v):
    v = v.replace('"', "")
    if name == "aspect-ratio" and "/" in v: x, y = v.split("/"); v = f"{float(x) / float(y):.3f}".rstrip("0").rstrip(".")
    if name == "stroke-width": v = v.replace("px", "")
    # Values Chromium words differently: used values for `auto`, and names for the same thing.
    v = SAME.get(name, {}).get(v, v)
    if name.endswith("radius"): v = v.split(" ")[0]
    if re.fullmatch(r"3\.35544e\+0?7px", v): v = "33554400px"
    return v

def page(job):
    name, (w, h) = job
    got = subprocess.run([str(HERE.parent / "leech"), "style", str(HERE / f"pages/{name}.html"), str(w), str(h)], capture_output=True, text=True)
    ours = json.loads(got.stdout)
    skip = {"head", "title", "style", "script", "meta", "link"}
    mine = [e for e in ours["elements"] if e["tag"] not in skip]
    names = [n for n in mine[0]["style"] if n not in SKIP]
    theirs = chromium(name, w, h, names)
    if [e["tag"] for e in mine] != [e["tag"] for e in theirs]: return name, "the trees differ", 0, 0, 0, 0, {}
    off, checked, waits, native = defaultdict(list), 0, 0, 0
    for a, b in zip(mine, theirs):
        if a["waits"]: waits += 1; continue
        for n in names:
            x, y = tidy(n, a["style"][n]), tidy(n, b["style"][n])
            if n.startswith("margin") and x == "auto": continue
            if n == "outline-width" and a["style"]["outline-style"] == "none": continue
            checked += 1
            if not same(n, x, y) and n in NATIVE.get(a["tag"], ()): native += 1; continue
            if not same(n, x, y): off[(n, x, y)].append(f"{a['tag']}:{a['line']}")
    return name, "", len(mine), checked, waits, native, off

def main():
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else ""
    jobs = [(n, s) for n, s in json.loads((HERE / "pages/meta.json").read_text()).items() if n.startswith(only)]
    bad = 0
    with ThreadPoolExecutor(4) as pool:
        for name, err, elements, checked, waits, native, off in pool.map(page, jobs):
            wrong = sum(map(len, off.values())); bad += wrong + bool(err)
            print(f"{name:14}{err or f'{elements:5} elements{checked:7} values{wrong:6} differ'}{f', {waits} elements wait on a container' if waits else ''}{f', {native} more on native controls' if native else ''}")
            for (n, x, y), where in sorted(off.items(), key=lambda t: -len(t[1])):
                print(f"    {n}: {x!r}, Chromium {y!r}  x{len(where)}  {' '.join(where if '--all' in sys.argv else where[:3])}")
    sys.exit(bad > 0)

main()
