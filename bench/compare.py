"""How far a renderer is from Chromium on the ten pages.

    python3 bench/compare.py -- ./leech render {html} {png} {w} {h} bench/fonts
    python3 bench/compare.py --time --only 08 -- COMMAND ...

`off` is the share of pixels where any channel differs by more than 25 of 255. `--time` adds the
median wall time of 7 runs and the peak memory. Renders land in bench/out/. Needs numpy and Pillow.
"""
import json, statistics, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent

# A child starts out with the peak memory of the process that made it, so a small one has to do that:
# this one, with numpy loaded, would put its own size under every renderer. It adds a floor of some 10 MB.
RUNNER = """import os, subprocess, sys, time
t = time.perf_counter()
p = subprocess.Popen(sys.argv[1:], stdout=subprocess.DEVNULL)
_, status, use = os.wait4(p.pid, 0)
print((time.perf_counter() - t) * 1e3, use.ru_maxrss / 1024, os.waitstatus_to_exitcode(status))"""

def run(cmd):
    p = subprocess.run([sys.executable, "-I", "-S", "-c", RUNNER, *cmd], capture_output=True, text=True, errors="replace")
    if p.returncode: return 0.0, 0.0, p.returncode, p.stderr
    ms, mb, code = p.stdout.split()
    return float(ms), float(mb), int(code), p.stderr

def main():
    if "--" not in sys.argv: sys.exit(__doc__)
    cut = sys.argv.index("--")
    opts, cmd = sys.argv[1:cut], sys.argv[cut + 1:]
    only = opts[opts.index("--only") + 1] if "--only" in opts else ""
    out = HERE / "out"; out.mkdir(exist_ok=True)
    for name, (w, h) in json.loads((HERE / "pages/meta.json").read_text()).items():
        if not name.startswith(only): continue
        png = out / f"{name}.png"; png.unlink(missing_ok=True)
        fill = [a.format(html=HERE / f"pages/{name}.html", png=png, w=w, h=h) for a in cmd]
        ms, mb, code, err = run(fill)
        if not png.exists(): print(f"{name:14} FAILED (exit {code}) {err.strip()[-200:]}"); continue
        a = np.asarray(Image.open(HERE / f"chromium/{name}.png").convert("RGB")).astype(int)
        b = np.asarray(Image.open(png).convert("RGB")).astype(int)
        if a.shape != b.shape: print(f"{name:14} WRONG SIZE {b.shape[1]}x{b.shape[0]}, wanted {w}x{h}"); continue
        d = np.abs(a - b)
        row = f"{name:14}{(d.max(2) > 25).mean() * 100:7.2f}% off{d.mean() / 2.55:7.2f}% mean"
        if "--time" in opts: row += f"{statistics.median(run(fill)[0] for _ in range(7)):8.1f} ms{mb:7.1f} MB"
        print(row)

main()
