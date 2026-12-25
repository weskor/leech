"""Asks Chromium how every sign, digit and space of the BMP and the emoji behaves at the end of a line, and writes the table that
`line_group` in layout.blood goes by:

    python3 bench/breaks.py > break_data.blood

A character belongs to the group of LINE_BREAKS in layout.blood that parts from the 34 samples as it does, or else to the nearest.
Letters are not asked for: all of them are alike but for those of Hebrew, Chinese, Japanese and Korean. Nor are the signs of scripts that
leech draws letter by letter.
"""
import html, json, os, re, subprocess, sys, tempfile, unicodedata
from pathlib import Path

SAMPLES = ["!", '"', "#", "$", "%", "'", "(", ")", "+", "-", "/", "0", "<", "?", "a", "|", "\u00a0", "\u201c", "\u00e9", "\u00b0", "\u2013", "\u2014", "\u3001", "\u00a3", "\u4e2d", "\u05d0", "\u05be", "\u060c", "\u061f", "\u0660", "\uff08", "\u3000", "\u2003", "\u00a1"]
RARE = [*range(0x700, 0x7C0), *range(0x800, 0xE00), *range(0xF00, 0x2000), *range(0xA000, 0xAC00)]
CHARS = [c for c in sorted({*range(0xA0, 0x1FC00)} - {*RARE}) if unicodedata.category(chr(c))[0] in "PSZN" or c in {0x3005, 0x303B, 0x309D, 0x309E, 0x30FC, 0x30FD, 0x30FE, 0xFF70, 0xFF9E, 0xFF9F}]
SCRIPT = """const chars = %s, samples = %s;
addEventListener('load', () => {
  const box = document.createElement('div'), out = []; document.body.append(box);
  for (let i = 0; i < chars.length; i += 300) {
    const part = chars.slice(i, i + 300).map(c => String.fromCodePoint(c)); box.replaceChildren();
    for (const c of part) for (const text of [...samples.map(s => s + c), ...samples.map(s => c + s)]) { const b = document.createElement('b'); b.textContent = text; box.append(b); }
    const high = [...box.children].map(b => b.offsetHeight > 12 ? 1 : 0), n = samples.length * 2;
    for (let k = 0; k < part.length; k++) out.push(high.slice(k * n, k * n + n).join(''));
  }
  box.remove(); const pre = document.createElement('pre'); pre.id = 'out'; pre.textContent = JSON.stringify(out); document.body.append(pre);
})"""

layout = (Path(__file__).resolve().parent.parent / "layout.blood").read_text()
rows = [int(x, 16) for x in re.findall(r"0x[0-9A-F]+", re.search(r"LINE_BREAKS: \[u64; 34\] = \[(.*?)\n\]", layout, re.S)[1])]
groups = ["".join(str(row >> g & 1) for row in rows) + "".join(str(rows[g] >> k & 1) for k in range(34)) for g in range(34)]
page = "<!DOCTYPE html><meta charset=utf-8><style>b { display: block; width: 0; font: 10px/10px sans-serif }</style><body><script>" + SCRIPT % (json.dumps(CHARS), json.dumps(SAMPLES)) + "</script>"
with tempfile.TemporaryDirectory() as tmp:
    (Path(tmp) / "page.html").write_text(page)
    got = subprocess.run([os.environ.get("CHROMIUM", "chromium"), "--headless", "--no-first-run", "--disable-gpu", f"--user-data-dir={tmp}/profile", "--virtual-time-budget=600000", "--dump-dom", f"file://{tmp}/page.html"], capture_output=True, text=True, timeout=600)
found = json.loads(html.unescape(re.search(r'<pre id="out">(.*?)</pre>', got.stdout, re.S)[1]))
ranges, found = [], dict(zip(CHARS, found))
for c in range(0xA0, 0x1FC00):
    if unicodedata.category(chr(c)) in ("Cn", "Co", "Cs") and c not in RARE: continue
    k = found.get(c)
    # Between the halves of a flag `after_letter` decides.
    g = 18 if k is None else 24 if 0x1F1E6 <= c <= 0x1F1FF else min(range(34), key=lambda g: (sum(x != y for x, y in zip(k, groups[g])), g))
    if not ranges or ranges[-1][1] != g: ranges.append((c, g))
print("/// Where a new group of characters at the end of a line starts, with its number in the last eight bits. Written by bench/breaks.py.\nnamespace leech\n")
print(f"priv const LINE_KINDS: [u32; {len(ranges)}] = [")
words = [f"0x{c << 8 | g:X}," for c, g in ranges]
for i in range(0, len(words), 14): print("    " + " ".join(words[i:i + 14]))
print("]")
