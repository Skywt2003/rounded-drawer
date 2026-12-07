#!/usr/bin/env python3
"""Delete only the exact research device, after verified transfer by controller."""
import argparse, json, pathlib, subprocess, time

base=pathlib.Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('--model',required=True);p.add_argument('--udid',required=True);a=p.parse_args()
active_path=base/'active.json'
if not active_path.exists():
    raise SystemExit('No active research device; refusing cleanup')
active=json.loads(active_path.read_text())
if (active['model'],active['udid'])!=(a.model,a.udid):raise SystemExit('Active model/UDID mismatch')
out=pathlib.Path(active['out'])
complete=json.loads((out/'complete.json').read_text())
if complete['udid']!=a.udid or complete['model']['type']!=a.model:raise SystemExit('Completion mismatch')
if not all((out/name).is_file() and (out/name).stat().st_size for name in complete['required']):raise SystemExit('Incomplete results')
def sim(*args,check=True):
    return subprocess.run(['xcrun','simctl',*args],text=True,capture_output=True,check=check,timeout=90).stdout
def device():
    devices=json.loads(sim('list','devices','-j'))['devices']
    return next((x for v in devices.values() for x in v if x['udid']==a.udid),None)
item=device()
if item is not None:
    if item['name']!='RoundedDrawer research '+complete['model']['name']:raise SystemExit('Refusing unrelated device')
    if item['state']!='Shutdown':sim('shutdown',a.udid)
    sim('delete',a.udid)
    if device() is not None:raise SystemExit('Device still exists after delete')
result={'udid':a.udid,'model':a.model,'deleted':True,'timestamp':time.time()}
(out/'cleanup.json').write_text(json.dumps(result,indent=2)+'\n')
active_path.unlink()
print(json.dumps(result))
