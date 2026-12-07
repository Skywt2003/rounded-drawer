#!/usr/bin/env python3
"""Fit normalized native medium-sheet edge motion to a unit-mass spring.
No third-party dependencies. Input is the AVAssetReader timestamp/edge CSV.
"""
import csv
import math
import statistics
import sys

def residual(t, omega, zeta):
    """Normalized remaining displacement, starting at 1 with zero velocity."""
    if t <= 0:
        return 1.0
    if abs(zeta - 1) < 1e-7:
        return (1 + omega*t) * math.exp(-omega*t)
    if zeta < 1:
        w = omega * math.sqrt(1-zeta*zeta)
        return math.exp(-zeta*omega*t)*(math.cos(w*t)+zeta*omega/w*math.sin(w*t))
    w = omega * math.sqrt(zeta*zeta-1)
    r1, r2 = -zeta*omega+w, -zeta*omega-w
    return (-r2*math.exp(r1*t)+r1*math.exp(r2*t))/(r1-r2)

def read_runs(path):
    with open(path) as source:
        records = list(csv.DictReader(source))
    rows = [(float(r['time']), int(r['top'])) for r in records]
    height = int(records[0]['height'])
    # Ignore the pre-launch application. A native visible cycle begins within
    # one pixel of the screen bottom, ends when the sheet leaves the screen.
    runs=[]
    current=[]
    for t,y in rows:
        if y >= height-22 and not current:
            current=[(t,y)]
        elif current and y >= 0:
            current.append((t,y))
        elif current:
            runs.append(current)
            current=[]
    for seq in runs:
        resting=min(y for _,y in seq)
        if len(seq)<30 or resting>height*.77: continue
        start=next(i for i, (_,y) in enumerate(seq) if y==resting)
        end=max(i for i, (_,y) in enumerate(seq) if y==resting)
        # Keep measured frames; allow independent phase offsets because captures
        # need not land on the exact animation start (particularly dismissal).
        # Exclude the 1px boundary sentinel, where screen clipping obscures the edge.
        for name, frames in [('open',seq[:start+1]),('close',seq[end+1:])]:
            span=height-resting
            result=[(t, (y-resting)/span if name=='open' else (height-y)/span)
                    for t,y in frames if y<height-1]
            if len(result)>5:
                t0=result[0][0]
                yield name, t0, [(t-t0,p) for t,p in result]

def optimize(samples):
    # Fit omega, damping ratio, elapsed time already underway at first sample.
    def mse(params):
        omega,zeta,elapsed=params
        if not (3<omega<100 and .3<zeta<4 and -.05<elapsed<.15): return float('inf')
        return sum((residual(t+elapsed,omega,zeta)-p)**2 for t,p in samples)/len(samples)
    best=[20.,1.,.02]
    for steps in ([8,.3,.02],[3,.1,.008],[1,.03,.003],[.3,.01,.001],[.1,.003,.0003],[.03,.001,.0001]):
        while True:
            candidates=[best]
            for i,step in enumerate(steps):
                for sign in (-1,1):
                    c=best[:];c[i]+=sign*step;candidates.append(c)
            candidate=min(candidates,key=mse)
            if candidate==best: break
            best=candidate
    return best, math.sqrt(mse(best))

if __name__=='__main__':
    by_direction={}
    for name,t0,frames in read_runs(sys.argv[1]):
        (omega,zeta,elapsed),rmse=optimize(frames)
        stiffness=omega**2
        damping=2*zeta*omega
        by_direction.setdefault(name,[]).append((stiffness,damping))
        print(f'{name:5} t={t0:.3f}s n={len(frames):2} omega={omega:.2f} zeta={zeta:.3f} stiffness={stiffness:.1f} damping={damping:.2f} phase={elapsed*1000:.1f}ms RMSE={rmse*100:.2f}%')
    for name, fits in by_direction.items():
        print(f'{name:5} median stiffness={statistics.median(v[0] for v in fits):.1f}, damping={statistics.median(v[1] for v in fits):.2f}')
