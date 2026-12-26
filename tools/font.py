# 重新裁切標題字型：python tools/font.py <NotoSansTC-VF.ttf>
import sys, re, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.subset import Subsetter, Options
root = pathlib.Path(__file__).resolve().parent.parent
t = ''.join((root / p).read_text(encoding='utf8') for p in ['index.html', 'js/spots.js', 'js/ui.js'])
heads = set(re.sub(r'[\x00-\x1f]', '', t)) | set(map(chr, range(32, 127)))
f = instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 800}); o = Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt']; o.hinting = False
s = Subsetter(o); s.populate(text=''.join(heads)); s.subset(f); f.flavor = 'woff2'; (root / 'assets/font').mkdir(exist_ok=True); f.save(root / 'assets/font/title.woff2'); print(len(heads), '字')
