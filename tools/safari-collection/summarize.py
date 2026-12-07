#!/usr/bin/env python3
"""Incremental, evidence-backed aggregate files (only completed folders)."""
import argparse, csv, json, pathlib

def summarize(evidence):
    evidence=pathlib.Path(evidence)
    devices=[];viewports=[];offsets=[];drawers=[]
    for base in sorted(evidence.iterdir()):
        if not base.is_dir() or not (base/'complete.json').exists() or not (base/'cleanup.json').exists():continue
        complete=json.loads((base/'complete.json').read_text())
        name=complete['model']['name'];slug=complete['model']['type']
        device=json.loads((base/'device.json').read_text())
        device['simulatorDeleted']=json.loads((base/'cleanup.json').read_text())['deleted']
        devices.append(device)
        for mode in ('compact','bottom','top'):
            for state in ('locked','expanded','collapsed'):
                file=base/f'{mode}-{state}.json'
                d=json.loads(file.read_text());s=d['sample']
                d['model']=name;d['evidence']=str(file.relative_to(evidence));viewports.append(d)
                offsets.append({'model':name,'type':slug,'mode':mode,'state':state,'screenWidth':s['screen']['width'],'screenHeight':s['screen']['height'],'dpr':s['dpr'],'svh':s['svh'],'lvh':s['lvh'],'dvh':s['dvh'],'visualHeight':s['visual']['height'],'delta':d['toolbarDelta'],'viewportTop':d['viewportTop'],'viewportBottom':d['viewportBottom'],'bottomOccupied':d['bottomOccupied'],'markerCount':d['pixelAnalysis']['consensusCount'],'screenshot':str((base/d['screenshot']).relative_to(evidence))})
            d=json.loads((base/f'{mode}-demo.json').read_text());b=d['estimatedScreenBoundsFromMeasuredOrigin'];o=d['opened']
            drawers.append({'model':name,'type':slug,'groundTruth':mode,'inferredMode':o['mode'],'underToolbar':o['underToolbar'],'expectedPhysicalBottomGapFromDOM':b['bottomGap'],'screenTopFromMeasuredOrigin':b['top'],'screenLeftFromDOM':b['left'],'screenRightFromDOM':b['right'],'screenshot':str((base/d['maskedScreenshot']).relative_to(evidence)),'evidence':str((base/f'{mode}-demo.json').relative_to(evidence))})
    for name,data in [('devices.json',devices),('safari-viewport-samples.json',viewports)]:
        (evidence/name).write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
    for name,data in [('safari-screen-offsets.csv',offsets),('drawer-validation.csv',drawers)]:
        if data:
            with (evidence/name).open('w',newline='') as f:
                w=csv.DictWriter(f,fieldnames=list(data[0]));w.writeheader();w.writerows(data)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('directory');a=p.parse_args()
    summarize(a.directory)
