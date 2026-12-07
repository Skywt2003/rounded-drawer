import csv, collections, math
from pathlib import Path

def sample(c,t):
 R,A,D,B=c
 u=1-t
 return 3*u*t*t*(D-B)+t**3*D, u**3*R+3*u*u*t*A+3*u*t*t*(D+B)+t**3*D

def predicted(c,y):
 R,A,D,B=c
 if y>=R:return 0.
 if y<D:return None
 lo=0.;hi=1.
 for _ in range(15):
  t=(lo+hi)/2
  if sample(c,t)[1]>y:lo=t
  else:hi=t
 return sample(c,(lo+hi)/2)[0]

def fit(rs,side):
 # reflect onto the left half; take only measured x>0.05; exclude unstable near-axis row.
 pts=[(min(x,y),max(x,y)) for y,x in rs if x>.045 and y>.2]
 if not pts:return [0,0,0,0],0,0
 cross=min(pts,key=lambda xy:abs(xy[0]-xy[1]))
 d=sum(cross)/2
 r=max(y for x,y in pts)*1.035
 # evaluate using ~65 well-sampled points; 2-pixel alpha noise is limited.
 pts=pts[::max(1,len(pts)//65)]
 def loss(c):
  R,A,D,B=c
  if not (R>A>D+B>D>0 and 0<B<D):return 1e9
  e=0
  for x,y in pts:
   # closest side when candidate diagonal differs slightly
   if y<D:y=D
   e+=(x-predicted(c,y))**2
  return e/len(pts)
 p=[r,r*.52,d,d*.42]
 if loss(p)>=1e9:p=[max(r,d*2.5),max(r*.58,d*1.5),d,d*.2]
 for step in [2.,.8,.3,.1,.03,.01]:
  for _ in range(250):
   cs=[p]
   for i in range(4):
    for sign in [-1,1]:
     q=p[:];q[i]+=step*sign;cs.append(q)
   candidate=min(cs,key=loss)
   if candidate==p:break
   p=candidate
 errors=[abs(x-predicted(p,max(y,p[2]))) for x,y in pts]
 return p,(sum(e*e for e in errors)/len(errors))**.5,max(errors)

def load(path):
 g=collections.defaultdict(list)
 for r in csv.DictReader(open(path)):
  y=(int(r['row'])+.5)/float(r['density'])
  g[r['model']].append((y,float(r['distanceLeft']),float(r['distanceRight'])))
 return g
if __name__=='__main__':
 import sys
 for name,rs in load(sys.argv[1]).items():
  print(name,flush=True)
  sides = [('left',[(r[0],r[1]) for r in rs]),('right',[(r[0],r[2]) for r in rs])] if 'Duo' in name else [('both',[(r[0],max(r[1],r[2])) for r in rs])]
  for side,pts in sides:
   p,rmse,mx=fit(pts,side)
   print(side,[round(v,3) for v in p], 'rms',round(rmse,3),'max',round(mx,3),flush=True)
