"""Writes the pictures the tests go by: tiny ones, with what avifdec (dav1d) makes of their planes.

    python3 -I bench/tests.py PROGRAM WORK FILE.. > samples_tests.blood

Run bench/compare.py and bench/colours.py over the same files first: the sum over RGBA is that of PROGRAM itself."""
import base64, os, subprocess, sys

prog, work = sys.argv[1:3]


def sum_of(d):
    h = 0xCBF29CE484222325
    for b in d:
        h = (h ^ b) * 0x100000001B3 & (1 << 64) - 1
    return h


print("/// Tiny pictures for the tests, written by bench/tests.py: name, file, sums over the planes, those of alpha and the bytes of RGBA as shown.")
print("namespace fleam.avif\n")
print("const SAMPLES: [(str, str, u64, u64, u64); %d] = [" % len(sys.argv[3:]))
for f in sys.argv[3:]:
    subprocess.run(["avifdec", "-j", "1", f, f"{work}/t.y4m"], check=True, capture_output=True)
    d = open(f"{work}/t.y4m", "rb").read()
    head, d = d.split(b"\n", 1)
    planes = d[d.index(b"\n") + 1:]
    if b"p10" in head or b"p12" in head or b"mono1" in head:
        pass
    else:
        planes = bytes(x for b in planes for x in (b, 0))
    out = []
    for how in ("raw", "alpha", "rgba"):
        subprocess.run([prog, how, f, f"{work}/t.{how}"], check=True, capture_output=True)
        out.append(open(f"{work}/t.{how}", "rb").read() if os.path.exists(f"{work}/t.{how}") else b"")
        if out[-1]:
            os.remove(f"{work}/t.{how}")
    if planes[:len(out[0])] != out[0] or len(planes) not in (len(out[0]), len(out[0]) + len(out[1])):
        sys.exit(f"{f}: not the planes of avifdec")
    print('    ("%s", "%s", %d, %d, %d),' % (os.path.basename(f)[:-5], base64.b64encode(open(f, "rb").read()).decode(), sum_of(out[0]), sum_of(out[1]), sum_of(out[2])))
print("]")
