#!/usr/bin/env python3
"""Fit measured screen masks individually; retain edge0/edge1 orientation ambiguity."""
import csv, importlib.util, json, collections, pathlib, sys
here=pathlib.Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('maskfit',here.parent/'fit-screen-corners.py')
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
source=pathlib.Path(sys.argv[1]);target=pathlib.Path(sys.argv[2])
groups=collections.defaultdict(list)
for r in csv.DictReader(source.open()):groups[r['model']].append(r)
results=[]
for model,rows in groups.items():
    info={'model':model,'width':int(rows[0]['width']),'height':int(rows[0]['height']),'density':int(rows[0]['density']),'status':rows[0]['maskStatus']}
    if info['status']=='measured':
        points=[((int(x['row'])+.5)/int(x['density']),[float(x[k]) for k in ('edge0Left','edge0Right','edge1Left','edge1Right')]) for x in rows]
        fits={}
        for name,i,j in [('left',0,2),('right',1,3)]:
            params,rmse,mx=module.fit([(y,max(a[i],a[j])) for y,a in points],name)
            fits[name]={'parameters':[round(v,6) for v in params],'rmse':round(rmse,6),'maxError':round(mx,6),'oppositeEdgeMaxDifference':round(max(abs(a[i]-a[j]) for y,a in points),6)}
        info['conservativeFits']=fits
    results.append(info)
    print(model,info['status'],flush=True)
target.write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
