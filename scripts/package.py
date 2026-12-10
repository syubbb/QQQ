"""Create a downloadable, self-contained source ZIP and a Pages artifact."""
import shutil,zipfile,hashlib,json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
# Cache identity follows static code/assets, never the hourly schedule revision.
manifest=json.loads((root/'mirror-manifest.json').read_text())
identity=hashlib.sha256(json.dumps({k:v['packagedSha256'] for k,v in manifest['files'].items() if k.startswith('static/')},sort_keys=True).encode()).hexdigest()[:16]
worker=root/'asset-cache.js'
worker.write_text(re.sub(r"const STATIC_VERSION='[^']*';",f"const STATIC_VERSION='{identity}';",worker.read_text()))
out=root/'downloads';out.mkdir(exist_ok=True)
archive=out/'stage-on-package.zip'
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p in sorted(root.rglob('*')):
        if not p.is_file() or any(x in p.relative_to(root).parts for x in ['.git','.github','downloads','_site','__pycache__']):continue
        z.write(p,Path('stage-on-package')/p.relative_to(root))
site=root/'_site'
if site.exists():shutil.rmtree(site)
site.mkdir()
for name in ['index.html','icon.svg','.nojekyll','static','data','downloads','asset-cache.js']:
    p=root/name
    if p.is_dir():shutil.copytree(p,site/name)
    else:shutil.copy2(p,site/name)
print(f'ZIP ready: {archive.stat().st_size:,} bytes')
