"""Recover the pinned production snapshot; subsequent builds use committed assets."""
import concurrent.futures,hashlib,json,re,subprocess,time
from pathlib import Path
root=Path(__file__).resolve().parents[1]
m=json.loads((root/'mirror-manifest.json').read_text())
def digest(b):return hashlib.sha256(b).hexdigest()
def patch(name,b):
    if name=='index.html':
        s=b.decode().replace('https://stage-on.kr/','https://syubbb.github.io/QQQ/')
        s=re.sub(r'<!-- Cloudflare Pages Analytics -->.*?<!-- Cloudflare Pages Analytics -->','',s,flags=re.S)
        s=re.sub(r'<script data-cfasync="false"[^>]*></script>','',s)
        s=re.sub(r'href="/cdn-cgi/l/email-protection#[^"]+"','href="mailto:pani7071@gmail.com"',s)
        return s.encode()
    if name=='static/app-IJN4JDBK.js':
        s=b.decode().replace('var Fe="wss://gongyeonjang-tour-realtime.gongyeonjang-tour.workers.dev/live"','var Fe=""')
        s=s.replace('new URL("/",location.hostname==="127.0.0.1"||location.hostname==="localhost"?location.origin:n(\'meta[property="og:url"]\').content)','new URL("./",location.href)')
        return s.encode()
    if name=='static/chunk-AR6YI33U.js':return b.replace(b'"/data/performances-"',b'"./data/performances-"')
    if name=='static/chunk-7JIRZ6TK.js':
        s=b.decode().replace('let e="wss://gongyeonjang-tour-realtime.gongyeonjang-tour.workers.dev/live"','let e=""')
        s=s.replace('async function Se(c,z){','async function Se(c,z){throw Error("Online hearts are unavailable in this static mirror");')
        return s.encode()
    return b
def recover(pair):
    name,info=pair;p=root/name
    if p.is_file() and digest(p.read_bytes())==info['packagedSha256']:return False
    # Download only exact public files from the pinned source origin.
    assert not name.startswith('/') and '..' not in Path(name).parts
    for attempt in range(3):
        r=subprocess.run(['curl','--fail','--silent','--show-error','--location','--max-time','90',m['source']+name],capture_output=True)
        if r.returncode==0 and digest(r.stdout)==info['sourceSha256']:break
        if attempt==2:raise RuntimeError(f'Cannot recover pinned asset: {name}; source missing or changed')
        time.sleep(1+attempt)
    b=patch(name,r.stdout)
    assert digest(b)==info['packagedSha256'],f'Patch mismatch: {name}'
    p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
    return True
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    restored=sum(pool.map(recover,m['files'].items()))
(root/'.nojekyll').touch()
print(f'Restored {restored} pinned assets; no source files executed during recovery.')
