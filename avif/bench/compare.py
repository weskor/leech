"""Holds the decoder against others: planes against avifdec (dav1d) byte for byte, rows of RGBA against those of avifdec.

    python3 -I bench/compare.py PROGRAM WORK FILE|FOLDER ..

PROGRAM is `leech.avif.run` as it was built, WORK a folder for what is written; answers of avifdec are kept there from run to run."""
import hashlib, os, subprocess, sys, concurrent.futures as cf
import numpy as np

prog, work = sys.argv[1:3]
files = []
for a in sys.argv[3:]:
    if os.path.isdir(a):
        files += [os.path.join(p, f) for p, _, fs in os.walk(a) for f in sorted(fs)]
    else:
        files.append(a)
files = [f for f in files if open(f, "rb").read(12)[4:8] == b"ftyp"]
os.makedirs(work, exist_ok=True)


def name(f):
    return os.path.join(work, hashlib.sha1(open(f, "rb").read()).hexdigest()[:16])


def run(*a):
    return subprocess.run(a, capture_output=True, text=True, timeout=300)


def y4m(path):
    """The planes in a y4m file as numbers of 16 bits, and those of its alpha."""
    d = open(path, "rb").read()
    e = d.index(b"\n")
    head = d[:e].decode().split()
    w, h = (int(next(x[1:] for x in head if x[0] == c)) for c in "WH")
    c = next(x[1:] for x in head if x[0] == "C")
    body = d[d.index(b"\n", e + 1) + 1:]
    deep = "p10" in c or "p12" in c or "mono10" in c or "mono12" in c
    v = np.frombuffer(body, "<u2" if deep else "u1").astype("<u2")
    cw, ch = (0, 0) if c.startswith("mono") else ((w + 1) // 2, (h + 1) // 2) if c.startswith("420") else ((w + 1) // 2, h) if c.startswith("422") else (w, h)
    n = w * h + 2 * cw * ch
    return v[:n], v[n:]


def theirs(f):
    to = name(f)
    if not os.path.exists(to + ".said"):
        a = run("avifdec", "-j", "1", "--ignore-icc", f, to + ".y4m")
        b = run("avifdec", "-j", "1", "--ignore-icc", "-d", "8", f, to + ".png")
        open(to + ".said", "w").write("ok" if a.returncode == 0 and b.returncode == 0 else (a.stderr + b.stderr).strip()[:200] or "failed")


def rgba(path):
    """Rows of RGBA out of a PNG, by magick."""
    d = subprocess.run(["magick", path, "-depth", "8", "RGBA:-"], capture_output=True, timeout=300).stdout
    return np.frombuffer(d, "u1").astype(int)


def check(f):
    to = name(f)
    said = open(to + ".said").read()
    out = []
    mine = to + ".raw"
    if said != "ok":
        return "theirs", "mine " + ("read it" if os.path.exists(mine) else "refused it") + "; theirs: " + said.replace("\n", " ")
    if not os.path.exists(mine):
        return "refused", ""
    a = np.fromfile(mine, "<u2")
    b, alpha = y4m(to + ".y4m")
    if len(a) != len(b):
        return "size", f"{len(a)} {len(b)}"
    if not np.array_equal(a, b):
        i = int(np.argmax(a != b))
        return "planes", f"{int((a != b).sum())} of {len(a)} differ, first at {i}: {a[i]} for {b[i]}"
    c = np.fromfile(to + ".alpha", "<u2") if os.path.exists(to + ".alpha") else a[:0]
    # avifdec writes alpha into a y4m only for some kinds; for the others that of the PNG has to do.
    if len(alpha) and not np.array_equal(c, alpha):
        return "alpha", f"{len(c)} {len(alpha)}, not the same"
    p, q = np.fromfile(to + ".rgba", "u1").astype(int), rgba(to + ".png")
    if len(p) != len(q):
        return "size of rgba", f" {len(p)} {len(q)}"
    if np.abs(p[3::4] - q[3::4]).max(initial=0) > (int(len(c) > 0) if a.max(initial=0) > 255 else 0):
        return "alpha", "not that of the PNG"
    clear = np.repeat(q[3::4] == 0, 4)
    d = np.where(clear, 0, np.abs(p - q))
    return "same", (int(d.max(initial=0)), int((d > 1).sum()), len(d))


with cf.ThreadPoolExecutor(6) as pool:
    list(pool.map(theirs, files))
    for f in files:
        for e in (".raw", ".alpha", ".rgba"):
            if os.path.exists(name(f) + e):
                os.remove(name(f) + e)
    lists = []
    for i in range(6):
        lists.append(os.path.join(work, f"list{i}"))
        open(lists[-1], "w").write("".join(f"{f}\t{name(f)}\n" for f in files[i::6]))
    said = list(pool.map(lambda l: run(prog, "list", l), lists))
    for s in said:
        if s.returncode:
            print("THE PROGRAM STOPPED:", s.stderr[-600:], s.stdout[-200:])
    why = {l.split("\t")[0]: l.split("\t")[3] for s in said for l in s.stdout.splitlines() if "\traw\t" in l}
    count, near = {}, {}
    for f, (kind, more) in zip(files, pool.map(check, files)):
        count[kind] = count.get(kind, 0) + 1
        if kind == "same":
            near.setdefault(more[0], []).append(more[1] / more[2])
        else:
            print(f"{kind}\t{f}\t{more}\t{why.get(f, '')}")
print(count)
print("RGBA beside avifdec, by the largest difference: how many files, and the largest share of numbers in one that are off by more than 1")
for k in sorted(near):
    print(f"  {k}: {len(near[k])} files, {100 * max(near[k]):.3f}%")
