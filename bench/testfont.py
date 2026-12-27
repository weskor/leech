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
