#!/usr/bin/env python3
"""Writes entity_data.blood: the names of characters that `html.blood` does not list itself, from a file of web-platform-tests:
    python3 bench/entities.py .../wpt/html/syntax/parsing/named-character-references-data.js > entity_data.blood"""
import re, sys

every = {m[1]: [int(x, 16) for x in m[2].split(",")] for m in re.finditer(r"'&([^']+)': \{ 'codepoints': \[([^\]]*)\]", open(sys.argv[1]).read())}
known = {x.split("=")[0] for x in re.search(r'const ENTITIES: str = "([^"]*)"', open("html.blood").read())[1].split()}
rest = sorted(k[:-1] for k in every if k.endswith(";") and k[:-1] not in known)
print("/// Written by `bench/entities.py`: change that, not this.\nnamespace fleam\n")
print("/// The names of characters that pages hardly use, each with its number, or two where it stands for a sign with another one on it.")
print('const RARE_NAMES: str = " %s "' % " ".join("%s=%s" % (k, "+".join(map(str, every[k + ";"]))) for k in rest))
