"""Sync the original site's dated public schedule, preserving its provenance."""
import hashlib,json,re,subprocess
from datetime import datetime,timedelta,timezone
from pathlib import Path
from zoneinfo import ZoneInfo
ROOT=Path(__file__).resolve().parents[1]
VENUES=('bluesquare','chungmu','charlotte','dcube','kspo','hongik','kwanglim','kepco','inspire-arena','gocheok','hwajeong','ticketlink-arena','bexco','goyang-stadium')
def validate(data,day):
    if not isinstance(data,dict) or data.get('version')!=1 or data.get('today')!=day:raise ValueError('Wrong snapshot version/date')
    collected=data.get('collectedAt')
    if not isinstance(collected,str):raise ValueError('Missing collection timestamp')
    datetime.fromisoformat(collected.replace('Z','+00:00'))
    for key in VENUES:
        row=data.get('venues',{}).get(key)
        if not isinstance(row,dict) or row.get('venueId')!=key or row.get('today')!=day or row.get('status') not in ('live','unavailable','unconfigured') or not isinstance(row.get('items'),list):raise ValueError('Invalid venue: '+key)
        for item in row['items']:
            if not isinstance(item,dict) or not all(isinstance(item.get(k),str) for k in ('id','title','start','end')):raise ValueError('Invalid performance')
            if not re.fullmatch(r'\d{4}-\d{2}-\d{2}',item['start']) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}',item['end']) or item['end']<item['start']:raise ValueError('Invalid performance dates')
    return data

def sync(root=ROOT,day=None):
    day=day or datetime.now(ZoneInfo('Asia/Seoul')).date().isoformat()
    url='https://stage-on.kr/data/performances-'+day+'.json'
    response=subprocess.run(['curl','--fail','--silent','--show-error','--location','--retry','2','--max-time','60',url],capture_output=True,check=True)
    # All validation completes before any currently served file is changed.
    data=validate(json.loads(response.stdout),day)
    payload=(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n').encode()
    digest=hashlib.sha256(payload).hexdigest()
    manifest=json.loads((root/'mirror-manifest.json').read_text())
    name='data/performances-'+day+'.json'
    changed=not (root/name).exists() or (root/name).read_bytes()!=payload
    if changed:
        (root/name).write_bytes(payload)
        manifest['files'][name]={'sourceSha256':None,'packagedSha256':digest,'bytes':len(payload),'localOnly':True,'synchronizedFrom':url}
    for p in (root/'data').glob('performances-*.json'):
        old=p.stem.removeprefix('performances-')
        if old<(datetime.fromisoformat(day)-timedelta(days=7)).date().isoformat():
            p.unlink();manifest['files'].pop(str(p.relative_to(root)),None);changed=True
    (root/'mirror-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    index=root/'index.html';html=index.read_text();html=re.sub(r'(<meta name="tour-schedule-revision" content=")[^"]*(")',lambda m:m[1]+digest[:16]+m[2],html)
    index.write_text(html)
    manifest['files']['index.html'].update(packagedSha256=hashlib.sha256(html.encode()).hexdigest(),bytes=len(html.encode()))
    (root/'mirror-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    status={'lastSuccessfulCheckAt':datetime.now(timezone.utc).isoformat(),'snapshotDate':day,'source':url,'sourceCollectedAt':data['collectedAt'],'sourceRefreshStatus':data.get('refreshStatus'),'venueCount':len(VENUES),'dataChanged':changed,'cadence':'hourly; extra check shortly after midnight Asia/Seoul'}
    (root/'data/sync-status.json').write_text(json.dumps(status,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(status,ensure_ascii=False))
    return changed
if __name__=='__main__':sync()
