#!/usr/bin/env python3
"""Run one model on macOS. Only the separate controller may delete it, after copy."""
import argparse, json, pathlib, subprocess, time, shutil, sys, traceback, os, re, statistics

BASE=pathlib.Path(__file__).resolve().parent
OUT=BASE/'results'
SAMPLES=BASE/'samples'
AXE=pathlib.Path('/tmp/rounded-drawer-axe-2.2.0/axe')
SIM=['xcrun','simctl']
RUNTIME='com.apple.CoreSimulator.SimRuntime.iOS-26-5'
ACTIVE=BASE/'active.json'
MODELS=json.loads((BASE/'devices.json').read_text())
MODES=('Compact','Bottom','Top')
PORT=4388

def log(m): print(time.strftime('%Y-%m-%d %H:%M:%S'),m,flush=True)
def run(args,timeout=45,check=True):
    r=subprocess.run([str(x) for x in args],capture_output=True,text=True,timeout=timeout)
    if check and r.returncode:raise RuntimeError(f'{args}: {r.returncode} {r.stderr.strip()} {r.stdout.strip()}')
    return r.stdout
def dump(p,d): p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
def wait_for(fn,t=20,interval=.6):
    end=time.monotonic()+t; last=None
    while time.monotonic()<end:
        try:
            v=fn()
            if v:return v
        except Exception as e:last=e
        time.sleep(interval)
    raise RuntimeError('Timed out waiting for state'+(f': {last}' if last else ''))

def walk(x):
    if isinstance(x,list):
        for y in x:yield from walk(y)
    elif isinstance(x,dict):
        yield x
        for y in x.get('children',[]):yield from walk(y)
class Device:
    def __init__(self,model,udid,out):
        self.model=model;self.udid=udid;self.out=out;self.w=model['width'];self.h=model['height'];self.dpr=model['dpr']
    def sim(self,*args,timeout=45,check=True):return run(SIM+[args[0],self.udid,*args[1:]],timeout,check)
    def axe(self,*args,timeout=45):return run([AXE,*args,'--udid',self.udid],timeout)
    def tree(self):return json.loads(self.axe('describe-ui'))
    def screen(self):return list(walk(self.tree()))
    def tap(self,x,y):self.axe('tap','-x',str(x),'-y',str(y))
    def screenshot(self,name,mask=None):
        path=self.out/name
        args=['io','screenshot']
        if mask:args+=['--mask',mask]
        self.sim(*args,str(path),timeout=25)
        if not path.exists() or path.stat().st_size<1000:raise RuntimeError(f'invalid screenshot {path}')
        return path
    def swipe(self,direction='up',small=False):
        x=self.w*.58
        start=self.h*(.82 if direction=='up' else .28)
        end=self.h*(.25 if direction=='up' else .76)
        if small:end=(start+end)/2
        self.axe('swipe','--start-x',str(x),'--start-y',str(start),'--end-x',str(x),'--end-y',str(end),'--duration','.45')
        time.sleep(.5)
    def swipe_content(self,row,top,direction='up'):
        x=self.w*.58
        vh=row['visual']['height']
        start=top+vh*(.78 if direction=='up' else .23)
        end=top+vh*(.22 if direction=='up' else .78)
        self.axe('swipe','--start-x',str(x),'--start-y',str(start),'--end-x',str(x),'--end-y',str(end),'--duration','.45')
        time.sleep(.5)
    def visible(self,n):
        f=n.get('frame') or {}; x,y,w,h=[f.get(k,0) for k in ['x','y','width','height']]
        return w>0 and h>0 and 20<y+h/2<self.h-65 and 0<x+w/2<self.w
    def find(self,nodes,*,id=None,label=None,typ=None):
        candidates=[n for n in nodes if (id is None or n.get('AXUniqueId')==id) and (label is None or n.get('AXLabel')==label) and (typ is None or n.get('type')==typ) and self.visible(n)]
        return max(candidates,key=lambda n:n['frame']['width']*n['frame']['height'],default=None)
    def tap_node(self,n):
        f=n['frame'];self.tap(f['x']+f['width']/2,f['y']+f['height']/2)
    def native(self):
        bundle='net.skywt.drawer-collection-native'
        saved=self.out/'native.json'
        if saved.exists() and (self.out/'native-masked.png').exists() and (self.out/'device.json').exists():
            d=json.loads(saved.read_text());self.w=d['logicalWidth'];self.h=d['logicalHeight'];self.dpr=d['scale'];self.capture_scale=d['nativeScale']
            log(f'{self.model["name"]}: reusing verified native measurements')
            return
        def app_data():
            try:
                return pathlib.Path(self.sim('get_app_container',bundle,'data',timeout=20).strip())/'Documents/native.json'
            except (RuntimeError,subprocess.TimeoutExpired):return None
        path=app_data()
        if not path:
            self.sim('install',str(BASE/'NativeProbe.app'),timeout=180)
            path=wait_for(app_data,60)
        native_frontmost=False
        if path.exists():
            try:native_frontmost=any(n.get('type')=='Application' and n.get('AXLabel')=='NativeProbe' for n in self.screen())
            except Exception:pass
        if not native_frontmost:
            try:self.sim('launch',bundle,timeout=300)
            except subprocess.TimeoutExpired:
                log('Native launch command timed out; waiting for the app-produced evidence')
        wait_for(lambda:path.exists(),300)
        d=json.loads(path.read_text());self.w=d['logicalWidth'];self.h=d['logicalHeight'];self.dpr=d['scale'];self.capture_scale=d['nativeScale']
        wait_for(lambda:any(n.get('type')=='Application' and n.get('AXLabel')=='NativeProbe' for n in self.screen()),90)
        shutil.copy2(path,saved)
        self.screenshot('native-masked.png','black')
        dump(self.out/'device.json',{'model':self.model,'udid':self.udid,'runtime':RUNTIME,'build':'23F77','native':d})
        log(f'{self.model["name"]}: native {self.w}×{self.h} @{self.dpr}, safeArea={d["safeArea"]}')
    def open_settings(self):
        self.sim('launch','com.apple.Preferences',timeout=90)
        time.sleep(1)
        for _ in range(24):
            nodes=self.screen()
            if not any(n.get('AXLabel')=='Settings' and n.get('type')=='Application' for n in nodes):
                time.sleep(1);continue
            headings={n.get('AXLabel') for n in nodes if n.get('type')=='Heading'}
            if 'Safari' in headings:
                modes={m:self.find(nodes,label=m,typ='Button') for m in MODES}
                if all(modes.values()) and all(90<n['frame']['y'] and n['frame']['y']+n['frame']['height']<self.h-35 for n in modes.values()):
                    return modes
                if any(modes.values()):
                    first=next(n for n in modes.values() if n)
                    self.swipe('down' if first['frame']['y']<90 else 'up',small=True)
                else:
                    # Short viewports can skip the entire Tabs section with a full swipe.
                    passed_tabs = bool(headings & {'History and Website Data', 'Settings for Websites', 'Reading List'})
                    self.swipe('down' if passed_tabs else 'up', small=True)
                continue
            if 'Apps' in headings:
                n=self.find(nodes,id='com.apple.mobilesafari',typ='Button')
                if n:self.tap_node(n);time.sleep(1)
                else:self.swipe('up')
                continue
            n=self.find(nodes,id='com.apple.settings.apps',typ='Button')
            if n:self.tap_node(n);time.sleep(1)
            else:self.swipe('up')
        raise RuntimeError('Safari Tabs settings not reached')
    def select(self,mode):
        modes=self.open_settings()
        self.tap_node(modes[mode]);time.sleep(.8)
        nodes=self.screen()
        modes={m:self.find(nodes,label=m,typ='Button') for m in MODES}
        if not all(modes.values()):raise RuntimeError('mode controls disappeared')
        rects={k:[v['frame'][x] for x in ['x','y','width','height']] for k,v in modes.items()}
        path=self.screenshot(f'{mode.lower()}-settings.png')
        counts=json.loads(run([BASE/'image-probe',path,self.capture_scale,'blue',json.dumps(rects)]))['bluePixelCounts']
        if counts[mode]<100 or any(counts[mode]<2*counts[x] for x in MODES if x!=mode):
            raise RuntimeError(f'Selected mode not verified by pixels: {counts}')
        dump(self.out/f'{mode.lower()}-settings.json',{'groundTruth':mode,'rects':rects,'bluePixelCounts':counts,'verified':True})
        log(f'{self.model["name"]}: Settings verified {mode} {counts}')
    def page(self,run_id,layout):
        url=f'http://127.0.0.1:{PORT}/probe.html?run={run_id}&layout={layout}'
        self.sim('openurl',url,timeout=90)
    def sample_lines(self,run_id):
        p=SAMPLES/(run_id+'.jsonl')
        if not p.exists():return []
        out=[]
        for line in p.read_text().splitlines():
            try:out.append(json.loads(line))
            except json.JSONDecodeError:pass
        return out
    def wait_sample(self,run_id,condition=lambda x:True,timeout=45):
        def read():
            rows=self.sample_lines(run_id)
            fresh=[x for x in rows if time.time()-x.get('serverTimestamp',0)<4]
            if len(fresh)<2:return None
            a,b=fresh[-2:]
            keys=('svh','lvh','dvh','inner','visual','scroll') if b.get('kind')!='demo' else ('open','transform','visibility','popup','mode')
            if any(a.get(k)!=b.get(k) for k in keys):return None
            return b if condition(b) else None
        return wait_for(read,timeout,.5)
    def dismiss_safari_tips(self):
        nodes=self.screen()
        if not any(n.get('AXLabel')=='Safari' and n.get('type')=='Application' for n in nodes):
            return
        for _ in range(3):
            nodes=self.screen()
            close=self.find(nodes,id='xmark.circle.fill',typ='Button')
            if not close:break
            self.tap_node(close);time.sleep(.7)
    def expanded(self,run_id):
        row=self.wait_sample(run_id)
        if abs(row['dvh']-row['svh'])>2:
            self.swipe('down')
            row=self.wait_sample(run_id,lambda x:abs(x['dvh']-x['svh'])<=2,15)
        if abs(row['dvh']-row['svh'])>2 or row['scroll']['y']>1:
            raise RuntimeError(f'not expanded at page top {row["dvh"]}/{row["svh"]} y={row["scroll"]["y"]}')
        return row
    def capture_viewport(self,run_id,mode,state,row):
        stamp=time.time()
        file=f'{mode.lower()}-{state}.png';path=self.screenshot(file)
        rows=self.sample_lines(run_id)
        # The caller waits for a settled state. Select the capture-nearest server sample.
        row=min(rows,key=lambda r:abs(r['serverTimestamp']-stamp))
        body_document_top=row['bodyRect']['top']+row['scroll']['y']
        pixel=json.loads(run([BASE/'image-probe',path,self.capture_scale,'markers',row['visual']['pageTop']-body_document_top]))
        if pixel['viewportTop'] is None or pixel['consensusCount']<2:
            raise RuntimeError(f'No consistent screenshot marker offsets for {file}: {pixel}')
        top=pixel['viewportTop'];visual_h=row['visual']['height']
        if abs(pixel['width']/self.capture_scale-row['screen']['width'])>1 or abs(pixel['height']/self.capture_scale-row['screen']['height'])>1:
            raise RuntimeError('screenshot / CSS framebuffer mismatch')
        result={'groundTruth':mode,'state':state,'sample':row,'screenshot':file,'captureTimestamp':stamp,'pixelAnalysis':pixel,'captureScale':self.capture_scale,'bodyDocumentTop':body_document_top,'viewportTop':top,'viewportBottom':top+visual_h,'bottomOccupied':row['screen']['height']-top-visual_h,'toolbarDelta':row['lvh']-row['svh'],'reachedLargeViewport':abs(row['visual']['height']-row['lvh'])<=2}
        # Accessibility frames are an independent simulator-only measurement, not
        # a proposed browser feature. The screenshot remains the primary evidence.
        try:
            labels={'Address','Page Menu','More','Back','Forward','Tabs','refresh','Show Tabs','Share','Bookmarks'}
            terms=('SafariWindow','CapsuleNavigationBar','NavigationBar','TabBar','Toolbar','CapsuleViewController')
            result['browserUI']=[{k:n.get(k) for k in ('AXLabel','AXUniqueId','type','frame')} for n in self.screen() if n.get('AXLabel') in labels or any(t in (n.get('AXUniqueId') or '') for t in terms)]
        except Exception as error:
            result['browserUIError']=str(error)
        dump(self.out/f'{mode.lower()}-{state}.json',result)
        log(f'{self.model["name"]} {mode} {state}: svh={row["svh"]} lvh={row["lvh"]} dvh={row["dvh"]} visual={visual_h} top={top} bottom={result["bottomOccupied"]}')
        shutil.copy2(SAMPLES/(run_id+'.jsonl'),self.out/(run_id+'.jsonl'))
        return result
    def demo(self,mode,top,expected_height,prefix):
        run_id=prefix+'-demo'
        self.sim('openurl',f'http://127.0.0.1:{PORT}/demo?run={run_id}',timeout=90)
        closed=self.wait_sample(run_id,lambda r:r.get('kind')=='demo' and not r['open'] and r.get('mode') and r.get('trigger'),60)
        if abs(closed['visual']['height']-expected_height)>2:
            raise RuntimeError(f'Demo viewport differs from locked probe: {closed["visual"]["height"]} vs {expected_height}')
        self.screenshot(f'{mode.lower()}-demo-closed.png')
        tr=closed['trigger'];self.tap(tr['x']+tr['width']/2,top+tr['y']+tr['height']/2)
        def settled(r):
            return r.get('kind')=='demo' and r['open'] and r.get('visibility')=='visible' and r.get('path') and r.get('transform') in ('none','matrix(1, 0, 0, 1, 0, 0)')
        opened=self.wait_sample(run_id,settled,25)
        self.screenshot(f'{mode.lower()}-demo-open.png','black')
        rect=opened['popup'];bounds={'top':top+rect['top'],'bottom':top+rect['bottom'],'left':rect['left'],'right':rect['right'],'bottomGap':self.h-(top+rect['bottom'])}
        if (BASE/'drawer-image-probe').exists():
            pixels=json.loads(run([BASE/'drawer-image-probe',self.out/f'{mode.lower()}-demo-open.png',self.capture_scale,'drawer',json.dumps(bounds)]))
            dump(self.out/f'{mode.lower()}-drawer-pixels.json',pixels)
        dump(self.out/f'{mode.lower()}-demo.json',{'groundTruth':mode,'closed':closed,'opened':opened,'estimatedScreenBoundsFromMeasuredOrigin':bounds,'maskedScreenshot':f'{mode.lower()}-demo-open.png'})
        shutil.copy2(SAMPLES/(run_id+'.jsonl'),self.out/(run_id+'.jsonl'))
        log(f'{self.model["name"]} {mode}: Demo inference={opened["mode"]}, enable={opened["underToolbar"]}, gap={bounds["bottomGap"]}')
    def collect_mode(self,mode,prefix):
        self.select(mode)
        pre=prefix+'-'+mode.lower()
        run_id=pre+'-locked';self.page(run_id,'locked')
        self.wait_sample(run_id,timeout=60)
        if mode=='Compact':self.dismiss_safari_tips()
        locked=self.capture_viewport(run_id,mode,'locked',self.expanded(run_id))
        run_id=pre+'-scroll';self.page(run_id,'scroll')
        expanded=self.capture_viewport(run_id,mode,'expanded',self.expanded(run_id))
        row=expanded['sample']
        for i in range(3):
            self.swipe_content(row,expanded['viewportTop'])
            try:row=self.wait_sample(run_id,lambda r:r['scroll']['y']>25,10)
            except RuntimeError:
                if i==2:raise
                continue
            if abs(row['dvh']-row['lvh'])<=2 and abs(row['visual']['height']-row['lvh'])<=2:break
        # Retain actual observed collapsed geometry even if it differs from lvh.
        # Fail if the toolbar did not change at all unless its range is zero.
        if row['lvh']-row['svh']>2 and row['visual']['height']<=expanded['sample']['visual']['height']+2:
            raise RuntimeError(f'Toolbar did not collapse: {row["visual"]}')
        self.capture_viewport(run_id,mode,'collapsed',row)
        self.demo(mode,locked['viewportTop'],locked['sample']['visual']['height'],pre)

def main():
    p=argparse.ArgumentParser();p.add_argument('--model',required=True);p.add_argument('--existing-udid');a=p.parse_args()
    model=next(m for m in MODELS if m['type']==a.model)
    if ACTIVE.exists():
        active=json.loads(ACTIVE.read_text())
        if active['model']!=model['type']:raise RuntimeError(f'Another research simulator is active: {active}')
        uid=active['udid'];out=pathlib.Path(active['out'])
        log(f'reusing active research device {uid}')
    else:
        if a.existing_udid:uid=a.existing_udid
        else:
            free=shutil.disk_usage(BASE).free
            if free<8*1024**3:raise RuntimeError(f'Insufficient free disk before creating device: {free/1024**3:.2f} GiB')
            uid=run(SIM+['create','RoundedDrawer research '+model['name'],'com.apple.CoreSimulator.SimDeviceType.'+model['type'],RUNTIME]).strip()
        out=OUT/model['type'];out.mkdir(parents=True,exist_ok=True)
        dump(ACTIVE,{'model':model['type'],'udid':uid,'out':str(out)})
    # A rerun uses fresh names; prior screenshot/raw items are retained if a phase fails.
    prefix=model['type']+'-'+str(int(time.time()))
    d=Device(model,uid,out)
    try:
        log(f'{model["name"]} start {uid}')
        states=json.loads(run(SIM+['list','devices','-j']))
        item=next(x for v in states['devices'].values() for x in v if x['udid']==uid)
        if not item['name'].startswith('RoundedDrawer research '):raise RuntimeError('Refusing non-research device')
        if item['state']!='Booted':d.sim('boot',timeout=120)
        log('Waiting for fully booted state')
        with (out/'boot.log').open('a') as f:
            subprocess.run([*SIM,'bootstatus',uid,'-b'],stdout=f,stderr=f,timeout=900,check=True)
        d.sim('ui','appearance','light')
        d.native()
        # Safari first launch can show start-page tips; load a throwaway local sample.
        run_id=prefix+'-warmup';d.page(run_id,'locked');d.wait_sample(run_id,timeout=90);d.dismiss_safari_tips()
        for mode in MODES:
            # On a retry the complete verified mode can be reused.
            required=[out/f'{mode.lower()}-{state}.json' for state in ('settings','locked','expanded','collapsed','demo')]
            if all(x.exists() for x in required):
                log(f'{model["name"]} {mode}: verified files already present');continue
            d.collect_mode(mode,prefix)
        required=[out/'native.json',out/'device.json',out/'native-masked.png']
        for mode in MODES:
            for state in ('settings','locked','expanded','collapsed','demo'):
                required.append(out/f'{mode.lower()}-{state}.json')
            for state in ('settings','locked','expanded','collapsed','demo-closed','demo-open'):
                required.append(out/f'{mode.lower()}-{state}.png')
        if not all(x.exists() and x.stat().st_size>0 for x in required):raise RuntimeError('missing evidence before completion')
        dump(out/'complete.json',{'model':model,'udid':uid,'required':[x.name for x in required],'completedAt':time.time()})
        log(f'COMPLETE {model["name"]} {uid}')
    except Exception:
        (out/'error.log').write_text(traceback.format_exc())
        raise
if __name__=='__main__':main()
