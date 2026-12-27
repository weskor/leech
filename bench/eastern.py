#!/usr/bin/env python3
"""Writes eastern_data.blood: the tables of the encodings with more than one byte a letter, as the Chromium of this machine decodes them,
which needs `chromium` and `brotli`:
    python3 bench/eastern.py > eastern_data.blood
A table has a code point, or none, for every pointer of the Encoding Standard. Each is kept as numbers of seven bits a byte, packed
with Brotli: 0 for none, else the step from the one before, 2n+1 up and 2n+2 down. In the Korean and the Chinese table the cells of the
old national standard (both bytes 0xA1 or more) go first. In the others, which follow the order of Unicode around those, 2n+1 means
that n code points that nothing has yet are passed over."""
import html, json, os, subprocess, sys, tempfile

SCRIPT = r'''
const out = {};
function table(key, name, count, bytes) {
  const d = new TextDecoder(name), a = [];
  for (let p = 0; p < count; p++) { const s = d.decode(new Uint8Array(bytes(p))); a.push(s.includes('\ufffd') ? 0 : [...s].length === 1 ? s.codePointAt(0) : 0); }
  out[key] = a;
}
table('jis', 'shift_jis', 11280, p => { const l = Math.floor(p / 188), t = p % 188; return [l + (l < 31 ? 0x81 : 0xC1), t + (t < 63 ? 0x40 : 0x41)]; });
table('jis2', 'euc-jp', 8836, p => [0x8F, 0xA1 + Math.floor(p / 94), 0xA1 + p % 94]);
table('korean', 'euc-kr', 23940, p => [0x81 + Math.floor(p / 190), 0x41 + p % 190]);
table('chinese', 'gb18030', 23940, p => [0x81 + Math.floor(p / 190), p % 190 + (p % 190 < 63 ? 0x40 : 0x41)]);
table('big', 'big5', 19782, p => [0x81 + Math.floor(p / 157), p % 157 + (p % 157 < 63 ? 0x40 : 0x62)]);
// Four bytes of gb18030, where a byte that is none counts as U+FFFD, which one of them stands for.
const d = new TextDecoder('gb18030');
out.four = Array.from({ length: 39420 }, (_, p) => d.decode(new Uint8Array([0x81 + Math.floor(p / 12600), 0x30 + Math.floor(p / 1260) % 10, 0x81 + Math.floor(p / 10) % 126, 0x30 + p % 10])).codePointAt(0));
document.body.innerHTML = '<pre>' + JSON.stringify(out) + '</pre>';
'''


def chromium():
    with tempfile.TemporaryDirectory() as d:
        open(f"{d}/t.html", "w").write("<!doctype html><meta charset=utf-8><body><script>" + SCRIPT + "</script>")
        r = subprocess.run(["chromium", "--headless=new", "--no-sandbox", "--disable-gpu", f"--user-data-dir={d}/profile", "--dump-dom", f"file://{d}/t.html"],
                           capture_output=True, text=True, timeout=200)
    return json.loads(html.unescape(r.stdout.split("<pre>")[1].split("</pre>")[0]))


def number(v):
    out = bytearray()
    while v >= 128:
        out.append(v & 127 | 128)
        v >>= 7
    out.append(v)
    return out


def packed(table, ordered):
    """As the comment above says; `ordered` for the two that go by the order of Unicode in part."""
    old = lambda p: not ordered or (p // 190 >= 32 and p % 190 >= 96)
    out, used, before = bytearray(), set(), 0
    for p in sorted(range(len(table)), key=lambda p: (not old(p), p)):
        x = table[p]
        if x == 0:
            out += number(0)
            continue
        if x < before:
            out += number((before - x) * 2 + 2)
        elif old(p):
            out += number((x - before) * 2 + 1)
        else:
            out += number(sum(1 for c in range(before + 1, x) if c not in used) * 2 + 1)
        used.add(x)
        before = x
    return subprocess.run(["brotli", "-q", "11", "-c"], input=bytes(out), capture_output=True, check=True).stdout


def quoted(b):
    return 'b"' + "".join(chr(c) if 32 <= c < 127 and chr(c) not in '"\\$' else f"\\x{c:02x}" for c in b) + '"'


t = chromium()
# Chromium's own for what the standard gives two letters; the decoder has those by itself.
for p in (1133, 1135, 1164, 1166):
    t["big"][p] = 0
# The private letters that Shift_JIS has are worked out.
t["jis"][8836:10716] = [0] * 1880
print("/// Written by `bench/eastern.py`: change that, not this.\nnamespace fleam\n")
for key, name, what in [("jis", "JIS", "JIS X 0208 with the letters Shift_JIS adds"), ("jis2", "JIS2", "JIS X 0212"), ("korean", "KOREAN", "EUC-KR"),
                        ("chinese", "CHINESE", "gb18030 in two bytes"), ("big", "BIG", "Big5")]:
    data = packed(t[key], key in ("korean", "chinese"))
    print(f"/// {what}.\nconst EAST_{name}: [u8; {len(data)}] = {quoted(data)}")
# Where the runs of the four bytes of gb18030 start: the steps of pointer and code point. One letter stands apart.
runs, before = bytearray(), None
last_p, last_c = 0, 0
for p, c in enumerate(t["four"]):
    if p == 7457:
        continue
    if c - p != before:
        runs += number(p - last_p) + number(c - last_c)
        before, last_p, last_c = c - p, p, c
print(f"/// The runs of gb18030 in four bytes: from each to the next the step of the pointer and that of the code point.\nconst EAST_RUNS: [u8; {len(runs)}] = {quoted(runs)}")
