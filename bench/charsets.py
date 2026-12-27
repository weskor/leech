#!/usr/bin/env python3
"""Writes charset_data.blood: the names of encodings and the letters of those with one byte a letter, from two files of web-platform-tests:
    python3 bench/charsets.py .../wpt/encoding/resources > charset_data.blood"""
import json, re, sys

at = sys.argv[1]
names = json.JSONDecoder().raw_decode(open(f"{at}/encodings.js").read().split("encodings_table =", 1)[1].strip())[0]
letters = open(f"{at}/single-byte-decoder.js").read()
index = {m[1]: json.loads("[" + m[2] + "]") for m in re.finditer(r'"([^"]+)":\s*\[([\d,\snul]+)\]', letters)}
print("/// Written by `bench/charsets.py`: change that, not this.\nnamespace fleam\n")
print("/// What an encoding is called, in small letters, by any of its names. Empty when there is none of that name.\nfn charset_named(label: str) -> str {\n    match label {")
for part in names:
    for one in part["encodings"]:
        if one["name"] in ("replacement",): continue
        print("        " + " | ".join(f'"{x}"' for x in one["labels"]) + f' => "{one["name"].lower()}",')
print('        _ => "",\n    }\n}\n')
def shown(c): return "\\u{fffd}" if c is None else f"\\u{{{c:x}}}" if c < 0xA1 or c in (0xAD, 0x5C) or 0x590 <= c < 0x700 or 0x200B <= c < 0x2010 or 0xE000 <= c < 0xF900 or 0xE31 <= c < 0xE50 else chr(c)
print("/// The 128 letters behind ASCII of an encoding with one byte a letter. Empty for all others.\nfn charset_letters(name: str) -> str {\n    match name {")
seen = {}
for name, list_ in index.items():
    text = "".join(shown(c) for c in list_)
    assert len(list_) == 128, name
    seen.setdefault(text, []).append(name.lower())
for text, who in seen.items():
    if "iso-8859-8" in who: who.append("iso-8859-8-i")
    print("        " + " | ".join(f'"{x}"' for x in who) + f' => "{text}",')
print('        _ => "",\n    }\n}')
