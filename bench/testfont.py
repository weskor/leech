"""Makes the small variable font that files_tests.blood reads, as WOFF2 and WOFF in base64:

    uv run --no-project --with fonttools --with brotli python bench/testfont.py

The same two files are in bench/more/fonts. It needs woff2_compress. Six glyphs of boxes and one round one, with weights from 100 to 900. The third is a WOFF with CFF2 outlines."""
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib.tables.TupleVariation import TupleVariation
import base64, io, pathlib, subprocess, tempfile
def box(w,h,x=50):
    p=TTGlyphPen(None); p.moveTo((x,0)); p.lineTo((x,h)); p.lineTo((x+w,h)); p.lineTo((x+w,0)); p.closePath(); return p.glyph()
def rnd():
    p=TTGlyphPen(None); p.moveTo((50,250)); p.qCurveTo((50,500),(250,500)); p.qCurveTo((450,500),(450,250)); p.qCurveTo((450,0),(250,0)); p.qCurveTo((50,0),(50,250)); p.closePath(); return p.glyph()
order=['.notdef','space','A','acute','Aacute','o']
fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(order)
fb.setupCharacterMap({32:'space',65:'A',0xC1:'Aacute',0xB4:'acute',111:'o'})
gl={'.notdef':box(400,700),'space':TTGlyphPen(None).glyph(),'A':box(500,700),'acute':box(100,100,0),'o':rnd()}
p=TTGlyphPen(gl); p.addComponent('A',(1,0,0,1,0,0)); p.addComponent('acute',(1,0,0,1,250,750)); gl['Aacute']=p.glyph()
fb.setupGlyf(gl); fb.setupHorizontalMetrics({'.notdef':(500,50),'space':(250,0),'A':(600,50),'acute':(100,0),'Aacute':(600,50),'o':(500,50)})
fb.setupHorizontalHeader(ascent=800,descent=-200); fb.setupNameTable({'familyName':'Fleam Test','styleName':'Regular'}); fb.setupOS2(sTypoAscender=800,sTypoDescender=-200,sTypoLineGap=0,usWinAscent=800,usWinDescent=200,sxHeight=500,sCapHeight=700,usWeightClass=400,fsSelection=0xC0); fb.setupPost(keepGlyphNames=False)
fb.setupFvar([('wght',100,400,900,'Weight')],[])
P={'wght':(0,1,1)}; N={'wght':(-1,-1,0)}
fb.setupGvar({'A':[TupleVariation(P,[(0,0),None,(200,0),None,(0,0),(200,0),(0,0),(0,0)]),TupleVariation(N,[(0,0),(0,0),(-300,0),(-300,0),(0,0),(-300,0),(0,0),(0,0)])],'Aacute':[TupleVariation(P,[(0,0),(100,20),(0,0),(200,0),(0,0),(0,0)])],'o':[TupleVariation(P,[None,(-40,0),None,None,None,(40,0),None,None,(0,0),(0,0),(0,0),(0,0)] if len(gl['o'].coordinates)==8 else [None]*(len(gl['o'].coordinates))+[(0,0)]*4)]})
fb.font.recalcTimestamp=False; fb.font['head'].created=fb.font['head'].modified=0
with tempfile.TemporaryDirectory() as tmp:
    at = pathlib.Path(tmp, "t.ttf")
    fb.save(at)
    subprocess.run(["woff2_compress", at], check=True, capture_output=True)
    print(base64.b64encode(at.with_suffix(".woff2").read_bytes()).decode())
fb.font.flavor = "woff"
out = io.BytesIO()
fb.font.save(out)
print(base64.b64encode(out.getvalue()).decode())

# The other kind of variable outlines, CFF2, in two parts with a subroutine each: number 0 of the first part draws a box that grows to
# the right, that of the second one that grows upwards. `A` goes by the first, `o` by the second.
from fontTools.misc.psCharStrings import T2CharString
from fontTools.varLib import builder
from fontTools.cffLib import FDSelect, SubrsIndex
fb = FontBuilder(1000, isTTF=False); fb.setupGlyphOrder([".notdef", "space", "A", "o"]); fb.setupCharacterMap({32: "space", 65: "A", 111: "o"})
fb.setupNameTable({"familyName": "Fleam Test Two", "styleName": "Regular"}); fb.setupFvar([("wght", 100, 400, 900, "Weight")], [])
draw = lambda *ops: T2CharString(program=list(ops))
fb.setupCFF2({".notdef": draw(), "space": draw(), "A": draw(-107, "callsubr"), "o": draw(-107, "callsubr")}, [{}, {}], [{"wght": (0, 1, 1)}, {"wght": (-1, -1, 0)}])
top = fb.font["CFF2"].cff.topDictIndex[0]
top.FDSelect = FDSelect(format=3); top.FDSelect.gidArray = [0, 0, 0, 1]
top.CharStrings.fdSelect = top.FDSelect
for part, ops in zip(top.FDArray, [
    # Its width is 500, 200 more at 900 and 300 less at 100.
    (50, 0, "rmoveto", 700, "vlineto", 500, 200, -300, 1, "blend", "hlineto", -700, "vlineto"),
    (50, 0, "rmoveto", 400, "hlineto", 500, 200, -300, 1, "blend", "vlineto", -400, "hlineto")]):
    part.Private.Subrs = SubrsIndex(); part.Private.Subrs.append(draw(*ops)); part.Private.Subrs[0].private = part.Private
fb.setupHorizontalMetrics({".notdef": (500, 50), "space": (250, 0), "A": (600, 50), "o": (500, 50)}); fb.setupHorizontalHeader(ascent=800, descent=-200)
fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, sTypoLineGap=0, usWinAscent=800, usWinDescent=200, sxHeight=500, sCapHeight=700, usWeightClass=400, fsSelection=0xC0); fb.setupPost(keepGlyphNames=False)
# `A` grows wider with its box.
store = builder.buildVarStore(builder.buildVarRegionList([{"wght": (0, 1, 1)}, {"wght": (-1, -1, 0)}], ["wght"]), [builder.buildVarData([0, 1], [(0, 0), (0, 0), (200, -300), (0, 0)], optimize=False)])
from fontTools.ttLib import newTable
from fontTools.ttLib.tables import otTables as ot
fb.font["HVAR"] = h = newTable("HVAR"); h.table = ot.HVAR(); h.table.Version = 0x00010000; h.table.VarStore = store; h.table.AdvWidthMap = h.table.LsbMap = h.table.RsbMap = None
fb.font.recalcTimestamp = False; fb.font["head"].created = fb.font["head"].modified = 0
fb.font.flavor = "woff"
out = io.BytesIO(); fb.font.save(out)
print(base64.b64encode(out.getvalue()).decode())

# Letters in colour, 1000 wide in an em of 1000 (dye_tests.blood). In the first `A` is a box in colour 0 with the right half in that of the text, `B` a gradient from
# colour 0 to 1 over the box, `C` one round its middle, `D` one that turns, `E` a box mixed with its lower half, `F` the letter `A` turned upside down, `G` itself for ever.
# Palette 0 is red and blue, 1 for light pages lime and white, 2 for dark ones yellow and black.
import struct, zlib
from fontTools.colorLib.builder import buildCOLR, buildCPAL
def named(fb, name):
    fb.setupHorizontalHeader(ascent=800, descent=-200); fb.setupNameTable({"familyName": name, "styleName": "Regular"}); fb.setupPost(keepGlyphNames=False)
    fb.setupOS2(sTypoAscender=800, sTypoDescender=-200, sTypoLineGap=0, usWinAscent=800, usWinDescent=200, sxHeight=500, sCapHeight=700, usWeightClass=400, fsSelection=0xC0)
    fb.font.recalcTimestamp = False; fb.font["head"].created = fb.font["head"].modified = 0
    fb.font.flavor = "woff"; out = io.BytesIO(); fb.font.save(out); print(base64.b64encode(out.getvalue()).decode())
order = [".notdef", "space", *"ABCDEFG", "all", "half", "low"]
def flat(x0, y0, x1, y1):
    p = TTGlyphPen(None); p.moveTo((x0, y0)); p.lineTo((x0, y1)); p.lineTo((x1, y1)); p.lineTo((x1, y0)); p.closePath(); return p.glyph()
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap({32: "space", **{ord(c): c for c in "ABCDEFG"}})
whole = flat(0, -200, 1000, 800)
fb.setupGlyf({".notdef": whole, "space": TTGlyphPen(None).glyph(), **{c: whole for c in "ABCDEFG"}, "all": whole, "half": flat(500, -200, 1000, 800), "low": flat(0, -200, 1000, 300)})
fb.setupHorizontalMetrics({g: (1000, 0) for g in order})
line = {"ColorStop": [(0.0, 0), (1.0, 1)], "Extend": "pad"}
over = lambda paint: {"Format": ot.PaintFormat.PaintGlyph, "Glyph": "all", "Paint": paint}
solid = lambda k: {"Format": ot.PaintFormat.PaintSolid, "PaletteIndex": k, "Alpha": 1.0}
fb.font["COLR"] = buildCOLR({
    "A": [("all", 0), ("half", 0xFFFF)],
    "B": over({"Format": ot.PaintFormat.PaintLinearGradient, "ColorLine": line, "x0": 0, "y0": 0, "x1": 1000, "y1": 0, "x2": 0, "y2": 1000}),
    "C": over({"Format": ot.PaintFormat.PaintRadialGradient, "ColorLine": line, "x0": 500, "y0": 300, "r0": 0, "x1": 500, "y1": 300, "r1": 500}),
    "D": over({"Format": ot.PaintFormat.PaintSweepGradient, "ColorLine": line, "centerX": 500, "centerY": 300, "startAngle": 0.0, "endAngle": 360.0}),
    "E": {"Format": ot.PaintFormat.PaintComposite, "CompositeMode": "src_out", "SourcePaint": over(solid(0)), "BackdropPaint": {"Format": ot.PaintFormat.PaintGlyph, "Glyph": "low", "Paint": solid(1)}},
    "F": {"Format": ot.PaintFormat.PaintRotateAroundCenter, "angle": 180.0, "centerX": 500, "centerY": 300, "Paint": {"Format": ot.PaintFormat.PaintColrLayers, "Layers": [over(solid(0)), {"Format": ot.PaintFormat.PaintGlyph, "Glyph": "half", "Paint": solid(1)}]}},
    "G": {"Format": ot.PaintFormat.PaintColrGlyph, "Glyph": "G"},
})
fb.font["CPAL"] = buildCPAL([[(1, 0, 0, 1), (0, 0, 1, 1)], [(0, 1, 0, 1), (1, 1, 1, 1)], [(1, 1, 0, 1), (0, 0, 0, 1)]], [0, 1, 2])
named(fb, "Fleam Dye")

# Pictures of 10 by 10 for a text of 10 pixels, 12 wide with what is around them: U+1F600 is green, U+2764 red, and the first of them with U+1F3FF behind it blue. No outlines.
def png(r, g, b):
    part = lambda kind, data: struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    return b"\x89PNG\r\n\x1a\n" + part(b"IHDR", struct.pack(">IIBBBBB", 10, 10, 8, 2, 0, 0, 0)) + part(b"IDAT", zlib.compress((b"\0" + bytes([r, g, b]) * 10) * 10, 9)) + part(b"IEND", b"")
from fontTools.ttLib.tables.DefaultTable import DefaultTable
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
order = [".notdef", "space", "smile", "heart", "skin", "dark"]
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap({32: "space", 0x1F600: "smile", 0x2764: "heart", 0x1F3FF: "skin"}, uvs=[(0x2764, 0xFE0F, None)])
addOpenTypeFeaturesFromString(fb.font, "feature ccmp { sub smile skin by dark; } ccmp;")
fb.setupHorizontalMetrics({g: (1200, 0) for g in order})
shots, at = b"\0\3\0\0", [0]
for c in [(0, 200, 0), (200, 0, 0), (200, 200, 0), (0, 0, 200)]:
    one = png(*c); shots += struct.pack(">BBbbB", 10, 10, 1, 8, 12) + struct.pack(">I", len(one)) + one; at.append(len(shots) - 4)
table = struct.pack(">HHI", 1, 17, 4) + b"".join(struct.pack(">I", x) for x in at)
side = struct.pack(">bbBbbbbbbbbb", 8, -2, 12, 0, 0, 0, 1, 0, 8, -2, 0, 0)
sizes = struct.pack(">IIII", 56, 8 + len(table), 1, 0) + side + side + struct.pack(">HHBBBb", 2, 5, 10, 10, 32, 1)
fb.font["CBLC"] = l = DefaultTable("CBLC"); l.data = struct.pack(">HHI", 3, 0, 1) + sizes + struct.pack(">HHI", 2, 5, 8) + table
fb.font["CBDT"] = b = DefaultTable("CBDT"); b.data = shots
for t in ("CBLC", "CBDT"): fb.font.tables[t] = fb.font[t]
named(fb, "Fleam Emoji")
