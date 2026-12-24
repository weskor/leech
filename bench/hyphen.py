#!/usr/bin/env python3
"""Writes hyphen_data.blood from the TeX patterns for American English (hyph-en-us.tex of hyph-utf8, which groff has as hyphen.en):
    python3 bench/hyphen.py /usr/share/groff/current/tmac/hyphen.en > hyphen_data.blood"""
import re, sys

# Common words that the patterns leave whole or part oddly.
MORE = """ev-ery ev-ery-one ev-ery-thing ev-ery-where prov-ince long-est new-est strong-est big-gest look-ahead ar-range ar-ranges ar-ranged
ar-range-ment ar-range-ments re-ar-range re-ar-ranged col-umns prom-ise prom-ises com-prom-ise com-prom-ises spell-ing spa-ces pro-cess
pro-cesses pro-cessed pro-ces-sor pro-ces-sors sub-pro-cess sub-pro-cesses driv-en driv-er driv-ers driv-ing weap-on weap-ons re-load
re-load-ing re-loaded to-pog-ra-phy ge-om-e-try over-view none-the-less not-with-stand-ing back-space re-us-able re-use
ap-pen-dix call-ers op-er-and op-er-ands pipe-line pipe-lines def-i-ni-tion def-i-ni-tions re-def-i-ni-tion life-span cul-tu-ral
which-ever ac-ro-nym off-load ab-so-lutely ar-chive ar-chives pro-ce-du-ral buf-fer buf-fers pal-ette tool-kit plu-ral
pad-ding dec-la-ra-tion dec-la-ra-tions port-able sat-el-lite pre-fers bool-ean re-write fall-ing al-lo-cate de-al-lo-cate
ob-li-ga-tion ob-li-ga-tions pre-par-ing eco-sys-tem prom-i-nent trip-let non-zero non-empty half-way pen-alty re-po-si-tion
asyn-chro-nous syn-chro-nous front-end name-space java-script anal-y-sis work-space data-base web-site ap-pli-ca-ble ap-pli-ca-bil-ity""".split()

text = open(sys.argv[1], encoding="ascii").read()
text = re.sub(r"%.*", "", text)
patterns = re.search(r"\\patterns\{(.*?)\}", text, re.S)[1].split()
whole = re.search(r"\\hyphenation\{(.*?)\}", text, re.S)[1].split()
letters = [re.sub(r"\d", "", p) for p in patterns]
assert max(map(len, letters)) <= 12 and len(set(letters)) == len(letters)

def rows(name, about, words):
    out, row = [], ""
    for w in words:
        if len(row) + len(w) > 150: out.append(row); row = ""
        row += (" " if row else "") + w
    out.append(row)
    print(f"\n/// {about}\npriv const {name}: [str; {len(out)}] = [\n" + "\n".join(f'    "{r}",' for r in out) + "\n]")

print("""/// Where English words may be parted, written by bench/hyphen.py; do not edit.
///
/// The patterns are those of TeX for American English, hyph-en-us.tex (ushyphmax.tex) of the hyph-utf8 package:
///   Copyright (C) 1990, 2004, 2005 Gerard D.C. Kuiken
///   Copying and distribution of this file, with or without modification, are permitted in any medium without royalty
///   provided the copyright notice and this notice are preserved.
namespace leech""")
rows("PATTERNS", "Letters with numbers between them: an odd one lets the word be parted there, and the highest one counts. A dot is the end of the word.", patterns)
rows("WHOLE_WORDS", "Words that go by themselves: those of TeX, then our own.", whole + [w for w in MORE if w not in whole])
