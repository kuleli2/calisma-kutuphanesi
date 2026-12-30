"""Dosyalar değişince sw.js içindeki sürümü ve dosya listesini yeniler: python3 katman/araclar/surum.py"""
import hashlib, json, pathlib, re
kok = pathlib.Path(__file__).resolve().parent.parent
f = sorted(p.relative_to(kok).as_posix() for p in kok.rglob('*') if p.is_file() and 'araclar' not in p.parts and p.name not in ('sw.js', 'README.md') and 'LICENSE' not in p.name)
v = hashlib.sha256(b''.join((kok / x).read_bytes() for x in f)).hexdigest()[:10]
s = (kok / 'sw.js').read_text('utf-8')
s = re.sub(r"const V = 'katman-[^']*', FILES = \[.*?\];", lambda _: f"const V = 'katman-{v}', FILES = {json.dumps(f)};", s, count=1, flags=re.S)
(kok / 'sw.js').write_text(s, 'utf-8')
print(v, len(f))
