# 更新離線快取清單與版本，並打包成可上傳 GitHub 的 ZIP：python tools/release.py
import hashlib, json, pathlib, re, zipfile
root = pathlib.Path(__file__).resolve().parent.parent
keep = ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets', 'icons', 'vendor']
extra = ['sw.js', 'README.md', 'LICENSE', '.nojekyll', 'package.json', 'tools', '.gitignore']
def walk(names):
    for n in names:
        p = root / n
        yield from ([p] if p.is_file() else sorted(q for q in p.rglob('*') if q.is_file() and '__pycache__' not in q.parts))
web = [p for p in walk(keep) if p.name != 'og.jpg']
h = hashlib.sha256()
for p in web: h.update(p.relative_to(root).as_posix().encode()); h.update(p.read_bytes())
ver = h.hexdigest()[:10]; names = ['./'] + [p.relative_to(root).as_posix() for p in web if p.name != 'index.html']
sw = (root / 'sw.js').read_text(encoding='utf8')
sw = re.sub(r"const V = '[^']*'", f"const V = '{ver}'", sw); sw = re.sub(r"const FILES = \[.*?\];", lambda m: 'const FILES = ' + json.dumps(names, ensure_ascii=False) + ';', sw, flags=re.S)
(root / 'sw.js').write_text(sw, encoding='utf8', newline='\n')
out = root / 'dist'; out.mkdir(exist_ok=True); z = out / 'kawaguchiko-3d.zip'
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as f:
    for p in walk(keep + extra): f.write(p, 'kawaguchiko-3d/' + p.relative_to(root).as_posix())
print(ver, len(names), '個快取檔', round(z.stat().st_size / 1e6, 1), 'MB', z)
