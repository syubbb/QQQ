"""Verify mirror integrity, static references, and self-contained GLB resources."""
import hashlib,json,re,struct
from pathlib import Path
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/'mirror-manifest.json').read_text())
for name,info in manifest['files'].items():
    p=root/name
    assert p.is_file(),f'Missing file: {name}'
    assert hashlib.sha256(p.read_bytes()).hexdigest()==info['packagedSha256'],f'Integrity mismatch: {name}'
refs=0
for p in root.rglob('*'):
    if not p.is_file() or p.suffix not in ['.js','.css','.html'] or any(x in p.parts for x in ['.git','_site']):continue
    s=p.read_text()
    if p.suffix=='.js':
        matches=re.findall(r'''(?:from\s*|import\s*\(?)["'](\./[^"']+\.js)["']''',s)
        matches+=re.findall(r'''["'](\./[^"']+\.(?:glb|webp|jpe?g|json))["']''',s)
    elif p.suffix=='.css':matches=re.findall(r'''url\(["']?([^"')]+)''',s)
    else:matches=re.findall(r'''(?:src|href)=["'](\./[^"']+)["']''',s)
    for v in matches:
        v=urlsplit(v).path
        target=root/v[2:] if v.startswith('./static/') else p.parent/v
        assert target.is_file(),f'{p.relative_to(root)} -> missing {v}'
        refs+=1
models=list((root/'static').glob('*.glb'))
for p in models:
    b=p.read_bytes();magic,version,length=struct.unpack('<III',b[:12])
    assert magic==0x46546c67 and version==2 and length==len(b),p
    size,kind=struct.unpack('<II',b[12:20]);g=json.loads(b[20:20+size])
    for entry in g.get('buffers',[])+g.get('images',[]):
        assert not entry.get('uri') or entry['uri'].startswith('data:'),f'External GLB dependency: {p}'
app=(root/'static/app-IJN4JDBK.js').read_text()
assert 'var Fe=""' in app
assert 'new URL("./",location.href)' in app
assert '"./data/performances-"' in (root/'static/chunk-AR6YI33U.js').read_text()
assert 'cloudflareinsights' not in (root/'index.html').read_text()
print(f'PASS: {len(manifest["files"])} SHA-256 hashes, {refs} local references, {len(models)} self-contained GLB models.')
print('3D rendering and mobile interaction remain UNVERIFIED: cloud browser WebGL disabled; user accepted this limitation.')
