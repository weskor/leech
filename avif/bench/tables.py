"""Writes data.blood from the tables in the AV1 specification.

    python3 -I bench/tables.py FOLDER > data.blood

FOLDER has the Markdown of the specification (github.com/AOMediaCodec/av1-spec)."""
import base64
import re
import sys
import zlib


def tables(folder):
    text = "".join(open(f"{folder}/{name}.md").read() for name in ("10.additional.tables", "08.decoding.process"))
    out = {}
    for m in re.finditer(r"^ *([A-Z][A-Za-z0-9_]*) *((?:\[[^\]=]*\] *)+)= *\{", text, re.M):
        i, depth = m.end() - 1, 0
        for j in range(i, len(text)):
            depth += {"{": 1, "}": -1}.get(text[j], 0)
            if depth == 0:
                break
        body = re.sub(r"/\*.*?\*/", "", re.sub(r"//.*", "", text[i:j + 1]), flags=re.S)
        stack, now = [], None
        for t in re.findall(r"[{}]|[^{},\s][^{},]*", body):
            if t == "{":
                stack.append(now)
                now = []
            elif t == "}":
                up = stack.pop()
                if up is None:
                    break
                up.append(now)
                now = up
            else:
                t = t.strip()
                times = re.fullmatch(r"(\d+) *\* *(\d+)", t)
                now.append(int(times[1]) * int(times[2]) if times else int(t) if re.fullmatch(r"-?\d+", t) else t)
        out.setdefault(m[1], now)
    return out


def rows(x):
    """The innermost lists."""
    if isinstance(x[0], list):
        for y in x:
            yield from rows(y)
    else:
        yield x


def packed(data):
    best = None
    for how in range(4):
        c = zlib.compressobj(9, zlib.DEFLATED, -15, 9, how)
        got = c.compress(bytes(data)) + c.flush()
        if best is None or len(got) < len(best):
            best = got
    return base64.b64encode(best).decode()


T = tables(sys.argv[1])
D = lambda name: T["Default_" + name + "_Cdf"]
colours = lambda which: [r for n in range(2, 9) for r in D(f"Palette_Size_{n}_{which}_Color")]

plain = [
    ("Y_MODE", D("Intra_Frame_Y_Mode"), "by the modes above and to the left"),
    ("UV_MODE", D("Uv_Mode_Cfl_Not_Allowed"), "by the mode of the light"),
    ("UV_MODE_CFL", D("Uv_Mode_Cfl_Allowed"), "the same, where colour may go by light"),
    ("ANGLE", D("Angle_Delta"), "by mode"),
    ("COPIES", D("Intrabc"), "whether a block is a copy"),
    ("PART_8", D("Partition_W8"), ""),
    ("PART_16", D("Partition_W16"), "then 32 and 64"),
    ("PART_32", D("Partition_W32"), None),
    ("PART_64", D("Partition_W64"), None),
    ("PART_128", D("Partition_W128"), ""),
    ("DEPTH_8", D("Tx_8x8"), "how often a transform is split, in blocks of 8"),
    ("DEPTH_16", D("Tx_16x16"), "then 32 and 64"),
    ("DEPTH_32", D("Tx_32x32"), None),
    ("DEPTH_64", D("Tx_64x64"), None),
    ("SPLIT", D("Txfm_Split"), "the same for copies, step by step"),
    ("FILTER_MODE", D("Filter_Intra_Mode"), ""),
    ("FILTER", D("Filter_Intra"), "by size of block"),
    ("SEGMENT", D("Segment_Id"), ""),
    ("SKIP", D("Skip"), ""),
    ("PAL_SIZE_Y", D("Palette_Y_Size"), ""),
    ("PAL_SIZE_UV", D("Palette_Uv_Size"), ""),
    ("PAL_Y", colours("Y"), "which colour, for 2 to 8 of them"),
    ("PAL_UV", colours("Uv"), ""),
    ("HAS_PAL_Y", D("Palette_Y_Mode"), ""),
    ("HAS_PAL_UV", D("Palette_Uv_Mode"), ""),
    ("DELTA_Q", D("Delta_Q"), ""),
    ("DELTA_LF", [D("Delta_Lf")] * 5, "one for all, then one for each of four"),
    ("TX_INTRA_1", D("Intra_Tx_Type_Set1"), ""),
    ("TX_INTRA_2", D("Intra_Tx_Type_Set2"), ""),
    ("TX_INTER_1", D("Inter_Tx_Type_Set1"), ""),
    ("TX_INTER_2", D("Inter_Tx_Type_Set2"), ""),
    ("TX_INTER_3", D("Inter_Tx_Type_Set3"), ""),
    ("MV_JOINT", D("Mv_Joint"), ""),
    ("MV_SIGN", [D("Mv_Sign")] * 2, "down, then right"),
    ("MV_CLASS", D("Mv_Class"), ""),
    ("MV_FIRST", [D("Mv_Class0_Bit")] * 2, ""),
    ("MV_BIT", D("Mv_Bit") * 2, ""),
    ("CFL_SIGN", D("Cfl_Sign"), ""),
    ("CFL_ALPHA", D("Cfl_Alpha"), ""),
    ("USE_WIENER", D("Use_Wiener"), ""),
    ("USE_GUIDED", D("Use_Sgrproj"), ""),
    ("RESTORE", D("Restoration_Type"), ""),
]
coded = [
    ("ALL_ZERO", "Txb_Skip", "by size of transform"),
    ("END_16", "Eob_Pt_16", "where the last number stands, in transforms of 16"),
    ("END_32", "Eob_Pt_32", None),
    ("END_64", "Eob_Pt_64", None),
    ("END_128", "Eob_Pt_128", None),
    ("END_256", "Eob_Pt_256", None),
    ("END_512", "Eob_Pt_512", None),
    ("END_1024", "Eob_Pt_1024", None),
    ("END_MORE", "Eob_Extra", ""),
    ("DC_SIGN", "Dc_Sign", ""),
    ("BASE_END", "Coeff_Base_Eob", "the last number"),
    ("BASE", "Coeff_Base", "any other"),
    ("MORE", "Coeff_Br", "what is above 2"),
]
shapes, values, where = [], [], []


def put(name, table, note, at):
    if name:
        where.append((name, at, note))
    for r in rows(table):
        assert r[-1] == 0 and r[-2] == 32768
        n = len(r) - 1
        if shapes and shapes[-1][0] == n and shapes[-1][1] < 65535:
            shapes[-1][1] += 1
        else:
            shapes.append([n, 1])
        values.extend(b - a for a, b in zip([0] + r[:-2], r[:-2]))
        at += n + 1
    return at


at = 0
for name, table, note in plain:
    at = put(name, table, note, at)
coef = at
for q in range(4):
    at = coef
    for name, table, note in coded:
        table = D(table)[q]
        at = put(None if q else name, table[:4] if name == "MORE" else table, note, at)
steps = [v for name in ("Dc_Qlookup", "Ac_Qlookup") for r in T[name] for v in (b - a for a, b in zip([0] + r[:-1], r))]
values += steps
assert all(0 <= v < 65536 for v in values)
head = bytes(b for n, k in shapes for b in (n, k & 255, k >> 8)) + b"\0"

print("""/// The tables of AV1 that are too long to write out, packed (deflate, then base64).
/// Not written by hand: `python3 -I bench/tables.py FOLDER > data.blood` writes this from the text of the specification.
namespace leech.avif
""")
print("/// Where the chances of each kind of symbol start in the list that `chances` makes. Those of the numbers of a transform come")
print("/// after the others, from `CODED` on.")
for name, a, note in where:
    print(f"priv const AT_{name}: u64 = {a}" + (f" // {note}" if note else ""))
print(f"priv const CODED: u64 = {coef}")
print(f"priv const ALL_CHANCES: u64 = {at}")
print("\n/// Runs of tables with equally many symbols (that number, then how many tables in two bytes, 0 at the end), then the chances and the")
print("/// sizes of steps, each as what is added to the one before it: first all low bytes, then all high ones.")
print(f'priv const CHANCES: str = "{packed(head + bytes(v & 255 for v in values) + bytes(v >> 8 for v in values))}"')
print(f"priv const CHANCES_LONG: u64 = {len(head) + 2 * len(values)}")
print(f"priv const CHANCES_MANY: u64 = {len(values)}")

# The matrices for 32 by 32 and 32 by 16; all others are parts of these, or lie on their side.
Q = [[[x for r in rows(p) for x in r] for p in level] for level in T["Quantizer_Matrix"]]


def slope(m, half):
    """What is left of each number after a guess from the three around it."""
    for i, r in enumerate(m):
        for j in range(i + 1 if half else 32):
            left, up = r[j - 1] if j else None, m[i - 1][j] if i else None
            guess = 32 if left is None and up is None else up if left is None else left if up is None else left + up - m[i - 1][j - 1]
            yield (r[j] - guess) & 255


W, H, off = T["Tx_Width"], T["Tx_Height"], T["Qm_Offset"]
for level in Q:
    for p in level:
        big = [p[336 + 32 * i:368 + 32 * i] for i in range(32)]
        wide = [p[2192 + 32 * i:2224 + 32 * i] for i in range(16)]
        for t in range(19):
            w, h = min(32, W[t]), min(32, H[t])
            m = [p[off[t] + w * i:off[t] + w * i + w] for i in range(h)]
            if w < h:
                m = [list(r) for r in zip(*m)]
            src = big if w == h else wide
            sy, sx = len(src) // len(m), 32 // len(m[0])
            y0, x0 = {1: 0, 2: 0, 4: 1, 8: 3}[sy], {1: 0, 2: 0, 4: 1, 8: 3}[sx]
            if (w, h) in ((16, 4), (4, 16)):
                y0, x0 = 1, 0
            assert m == [[src[y0 + sy * i][x0 + sx * j] for j in range(len(m[0]))] for i in range(len(m))], (t, w, h)
bigs = [b for p in (0, 1) for l in range(15) for b in slope([Q[l][p][336 + 32 * i:368 + 32 * i] for i in range(32)], True)]
wides = [b for p in (0, 1) for l in range(15) for b in slope([Q[l][p][2192 + 32 * i:2224 + 32 * i] for i in range(16)], False)]
print("\n/// Matrices that weigh the steps, for light and then colour, 15 levels each: the lower left half of 32 by 32, and after all of")
print("/// those 32 by 16. A number is what is left after a guess from the ones to the left, above and between those.")
print(f'priv const WEIGHTS: str = "{packed(bigs + wides)}"')
g = [v & 4095 for v in T["Gaussian_Sequence"]]
print("\n/// The 2,048 random numbers all film grain is made of, 12 bits each.")
print(f'priv const GRAINS: str = "{base64.b64encode(bytes(b for a, c in zip(g[::2], g[1::2]) for b in (a >> 4, (a & 15) << 4 | c >> 8, c & 255))).decode()}"')
