"""Recover the pinned production snapshot; subsequent builds use committed assets."""
import concurrent.futures,hashlib,json,re,subprocess,time
from pathlib import Path
root=Path(__file__).resolve().parents[1]
m=json.loads((root/'mirror-manifest.json').read_text())
def digest(b):return hashlib.sha256(b).hexdigest()
def recover(pair):
    name,info=pair;p=root/name
    if p.is_file() and digest(p.read_bytes())==info['packagedSha256']:return False
    if info.get('localOnly') or info['sourceSha256'] != info['packagedSha256']:
        raise RuntimeError(f'Modified project file must be restored from Git: {name}')
    # Download only exact public files from the pinned source origin.
    assert not name.startswith('/') and '..' not in Path(name).parts
    for attempt in range(3):
        r=subprocess.run(['curl','--fail','--silent','--show-error','--location','--max-time','90',m['source']+name],capture_output=True)
        if r.returncode==0 and digest(r.stdout)==info['sourceSha256']:break
        if attempt==2:raise RuntimeError(f'Cannot recover pinned asset: {name}; source missing or changed')
        time.sleep(1+attempt)
    b=r.stdout
    assert digest(b)==info['packagedSha256'],f'Patch mismatch: {name}'
    p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
    return True
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    restored=sum(pool.map(recover,m['files'].items()))
(root/'.nojekyll').touch()
print(f'Restored {restored} pinned assets; no source files executed during recovery.')
