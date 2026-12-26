"""Holds rows of RGBA against what the formulas of ITU-T H.273 give for the planes, worked out in floating point.

    python3 -I bench/colours.py PROGRAM WORK FILE|FOLDER ..

Only for files with one picture that is not turned or cut."""
import os, re, subprocess, sys
import numpy as np

prog, work = sys.argv[1:3]
files = [os.path.join(a, f) for a in sys.argv[3:] if os.path.isdir(a) for f in sorted(os.listdir(a))] + [a for a in sys.argv[3:] if not os.path.isdir(a)]
os.makedirs(work, exist_ok=True)
K = {1: (.2126, .0722), 2: (.299, .114), 4: (.3, .11), 5: (.299, .114), 6: (.299, .114), 7: (.212, .087), 9: (.2627, .0593), 12: (.2126, .0722)}
worst, count = 0, {}
for f in files:
    said = subprocess.run(["avifdec", "--ignore-icc", "--info", f], capture_output=True, text=True).stdout
    if "Transformations: None" not in said:
        continue
    get = lambda k: re.search(re.escape(k) + r"\s*: (\S+)", said).group(1)
    w, h = map(int, get("Resolution").split("x"))
    d, full, m, kind = int(get("Bit Depth")), get("Range") == "Full", int(get("Matrix Coeffs.")), get("Format")[3:]
    r = subprocess.run([prog, "raw", f, f"{work}/c.raw"], capture_output=True, text=True)
    s = subprocess.run([prog, "rgba", f, f"{work}/c.rgba"], capture_output=True, text=True)
    if "error" in r.stdout + s.stdout or r.returncode or s.returncode or (m not in K and m not in (0, 8)):
        print("left out", f, (r.stdout + r.stderr).split("\t")[-1].strip()[:100])
        continue
    v = np.fromfile(f"{work}/c.raw", "<u2").astype(float)
    one = 2 ** (d - 8)
    top = 2 ** d - 1
    y = v[:w * h].reshape(h, w)
    if m == 0:
        g, b, r_ = v.reshape(3, h, w)
        rgb = [(p - (0 if full else 16 * one)) / (top if full else 219 * one) for p in (r_, g, b)]
    else:
        y = y / top if full else (y - 16 * one) / (219 * one)
        c = []
        cw, ch = {"420": ((w + 1) // 2, (h + 1) // 2), "422": ((w + 1) // 2, h), "444": (w, h), "400": (0, 0)}[kind]
        for i in range(2 if cw else 0):
            p = v[w * h + i * cw * ch:][:cw * ch].reshape(ch, cw)
            for axis, n, half in ((1, w, cw != w), (0, h, ch != h or kind == "420")):
                if half and kind != "444" and not (axis == 0 and kind == "422"):
                    at = np.arange(n)
                    near = at // 2
                    other = np.clip(near + np.where(at % 2, 1, -1), 0, p.shape[axis] - 1)
                    if axis:
                        other[-1] = near[-1]  # the last pixel of a row goes by its own colour alone, as in libyuv
                    p = .75 * p.take(near, axis) + .25 * p.take(other, axis)
            c.append((p - 128 * one) / (top if full else 224 * one))
        u, t = c if c else (0 * y, 0 * y)
        if m == 8:
            rgb = [y - u + t, y + u, y - u - t]
        else:
            kr, kb = K[m]
            kg = 1 - kr - kb
            rgb = [y + 2 * (1 - kr) * t, y - 2 * kb * (1 - kb) / kg * u - 2 * kr * (1 - kr) / kg * t, y + 2 * (1 - kb) * u]
    want = np.clip(np.stack(rgb, -1), 0, 1) * 255
    got = np.fromfile(f"{work}/c.rgba", "u1").reshape(h, w, 4)
    if "Absent" not in get("Alpha"):
        got, want = got[got[..., 3] == 255], want[got[..., 3] == 255] if "Premult" not in said else want[got[..., 3] == 255]
        got = got[:, :3]
    else:
        got = got[..., :3]
    off = np.abs(got - want).max(initial=0)
    worst = max(worst, off)
    if off > .51:
        print(f, round(off, 3))
    count[off <= .51] = count.get(off <= .51, 0) + 1
print(count, "worst", round(worst, 4))
