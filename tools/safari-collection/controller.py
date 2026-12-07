#!/usr/bin/env python3
"""Local controller: collect one, copy evidence, verify, delete only that simulator."""
import argparse, json, pathlib, subprocess, time, shutil, traceback, sys, tempfile, hashlib, os
from summarize import summarize

HERE=pathlib.Path(__file__).resolve().parent
ROOT=HERE.parent.parent
EVIDENCE=ROOT/'evidence/all-iphone-26'
MODELS=json.loads((HERE/'devices.json').read_text())
REMOTE='/tmp/rounded-drawer-collection'
SSH=['ssh','-o','BatchMode=yes','-o','ConnectTimeout=10','mac-mini']
SCP=['scp','-q','-o','BatchMode=yes','-r']
def log(s):print(time.strftime('%Y-%m-%d %H:%M:%S'),s,flush=True)
def call(args,timeout=900,capture=False,check=True):
    r=subprocess.run(args,timeout=timeout,text=True, capture_output=capture,check=check)
    return r.stdout if capture else r.returncode
def remote(command,**kwargs):return call(SSH+[command],**kwargs)
def write_progress(state,model=None,error=None):
    completed=[m['type'] for m in MODELS if (EVIDENCE/m['type']/'cleanup.json').exists()]
    data={'status':state,'activeModel':model,'completed':completed,'completedCount':len(completed),'total':len(MODELS),'timestamp':time.time()}
    if error:data['error']=error
    p=EVIDENCE/'progress.json';tmp=p.with_suffix('.tmp');tmp.write_text(json.dumps(data,indent=2)+'\n');tmp.replace(p)
def verify(folder,model):
    complete=json.loads((folder/'complete.json').read_text())
    if complete['model']['type']!=model:raise RuntimeError('Wrong manifest model')
    for name in complete['required']:
        path=folder/name
        if not path.is_file() or path.stat().st_size<1:raise RuntimeError('missing '+name)
        if path.suffix=='.json':json.loads(path.read_text())
        if path.suffix=='.png':
            with path.open('rb') as f:
                if f.read(8)!=b'\x89PNG\r\n\x1a\n':raise RuntimeError('invalid PNG '+name)
    for mode in ('compact','bottom','top'):
        s=json.loads((folder/f'{mode}-settings.json').read_text())
        if not s['verified'] or s['groundTruth'].lower()!=mode:raise RuntimeError('mode label unverified')
        for state in ('locked','expanded','collapsed'):
            v=json.loads((folder/f'{mode}-{state}.json').read_text())
            rid=v['sample']['run']
            raw=folder/(rid+'.jsonl')
            if not raw.exists() or not raw.stat().st_size:raise RuntimeError('missing raw samples '+rid)
            if v['groundTruth'].lower()!=mode or v['state']!=state:raise RuntimeError('wrong viewport labels')
            if v['pixelAnalysis']['consensusCount']<2:raise RuntimeError('screenshot calibration failed')
    return complete

def copy_completed(model):
    target=EVIDENCE/model
    with tempfile.TemporaryDirectory(prefix='.copy-',dir=EVIDENCE) as tmp:
        source=f'mac-mini:{REMOTE}/results/{model}'
        call(SCP+[source,tmp],timeout=180)
        folder=pathlib.Path(tmp)/model
        complete=verify(folder,model)
        if target.exists():
            # Collection owns this directory; preserve existing evidence on retry.
            for f in folder.iterdir(): shutil.copy2(f,target/f.name)
        else:shutil.move(str(folder),str(target))
        verify(target,model)
        manifest={str(p.relative_to(target)):hashlib.sha256(p.read_bytes()).hexdigest() for p in target.iterdir() if p.is_file()}
        (target/'sha256.json').write_text(json.dumps(manifest,indent=2)+'\n')
    return complete

def main():
    p=argparse.ArgumentParser();p.add_argument('--start',default=None);args=p.parse_args()
    EVIDENCE.mkdir(parents=True,exist_ok=True)
    started=args.start is None
    for item in MODELS:
        model=item['type']
        if model==args.start:started=True
        if not started:continue
        target=EVIDENCE/model
        if (target/'cleanup.json').exists():log('Skip completed '+model);continue
        write_progress('collecting',model)
        try:
            existing=remote(f'test ! -f {REMOTE}/results/{model}/complete.json || echo complete',capture=True,timeout=30).strip()
            if existing!='complete':
                rc=remote(f'cd {REMOTE} && python3 -u collect.py --model {model}',timeout=2400,check=False)
                if rc:
                    log(f'Retry same active model: {model}')
                    rc=remote(f'cd {REMOTE} && python3 -u collect.py --model {model}',timeout=2400,check=False)
                if rc:raise RuntimeError(f'Collection failed twice for {model}; stopped without creating another device')
            write_progress('copying',model)
            complete=copy_completed(model)
            uid=complete['udid']
            write_progress('deleting',model)
            output=remote(f'cd {REMOTE} && python3 cleanup.py --model {model} --udid {uid}',capture=True,timeout=180)
            report=json.loads(output.strip().splitlines()[-1])
            if not report.get('deleted') or report.get('udid')!=uid:raise RuntimeError('Cleanup unverified')
            (target/'cleanup.json').write_text(json.dumps(report,indent=2)+'\n')
            summarize(EVIDENCE)
            write_progress('completed-device',model)
            log('COPIED AND DELETED '+model+' '+uid)
        except Exception as e:
            write_progress('blocked',model,str(e));log(traceback.format_exc());return 1
    write_progress('complete');log('All collection devices completed and deleted');return 0
if __name__=='__main__':sys.exit(main())
