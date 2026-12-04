"""Experience layout v2 ("attached"): every rope bridge starts and ends ON the summit plateau of a rock spire.
Replaces layout.py's floating round landings + free-standing stairs. Run:  python3 layout_attached.py  -> prints the W object for src/js/11-experience-ascent.js
Needs ./plateaus/ (clear-summit height maps measured from the exp-pillar-*.bin.gz models, see README "Experience scenery").
Model space: origin bottom-centre, 1 unit = 1 height; world = pos + Ry(yaw) @ (SC * model). Bridge: 22 long, sheared (not pitched) so the posts stay vertical."""
import numpy as np, json, os
from scipy import ndimage as ndi
HERE=os.path.dirname(os.path.abspath(__file__))
BS=22.0; NB=5; RISE=7.0; ANG=[35,-35,35,-35,35]; SC=46.0; FAR_SC=48.0
DECK=np.array([[0,.0358],[.1,.0375],[.2,.0425],[.3,.0535],[.4,.0705],[.45,.0716],[.5,.0716]]); YE=.0716
ORDER=['pillarB','pillarC','pillarB','pillarC','pillarB','pillarC']      # spire carrying station k (pillarA's summit is too narrow for a bridgehead, it only appears as background)
KEY={'pillarA':'a','pillarB':'b','pillarC':'c'}; H0={'pillarA':.737,'pillarB':.698,'pillarC':.757}
PL=json.load(open(os.path.join(HERE,'plateaus','plateaus.json')))
def Ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def hv(a): a=np.radians(a); return np.array([np.sin(a),0,-np.cos(a)])
def ydeck(z): return np.interp(abs(z),DECK[:,0],DECK[:,1])
H=[hv(a) for a in ANG]
def load(m):
    z=np.load(os.path.join(HERE,'plateaus','pillar-%s-hf.npz'%KEY[m])); fl=z['floor']; ob=z['obst']; cs=float(z['cs']); x0=float(z['x0']); z0=float(z['z0'])
    plat=(~np.isnan(fl))&(np.abs(np.nan_to_num(fl,nan=9)-H0[m])<.03); lab,k=ndi.label(ndi.binary_closing(plat,iterations=2)); 
    p=PL['exp-pillar-'+KEY[m]]; ci=int((p['cx']-x0)/cs); cj=int((p['cz']-z0)/cs); plat=lab==lab[ci,cj]
    return dict(plat=plat,clear=plat&~ob,cs=cs,x0=x0,z0=z0,c=np.array([p['cx'],p['cz']]),r=p['r'],h=p['h'],decor=np.array(p['decor']))
M={m:load(m) for m in set(ORDER)}
def cell(m,x,z):
    d=M[m]; i=int((x-d['x0'])/d['cs']); j=int((z-d['z0'])/d['cs'])
    if i<0 or j<0 or i>=d['plat'].shape[0] or j>=d['plat'].shape[1]: return False,False
    return bool(d['plat'][i,j]),bool(d['clear'][i,j])
def model_dir(theta,Hh): c,s=np.cos(theta),np.sin(theta); return np.array([c*Hh[0]-s*Hh[2], s*Hh[0]+c*Hh[2]])   # Ry(-theta) @ H, xz
def arm(m,theta,Hh,strip=2.2):
    """edge distance (world) of the summit along heading Hh from the plateau centre, and whether a strip (+-strip world units, the bridge deck is +-2.2) from the centre to just past the lip is free of shrines/fences/trees"""
    d=M[m]; md=model_dir(theta,Hh); nrm=np.array([-md[1],md[0]]); step=d['cs']*.5; t=0.; miss=0; edge=0.
    while t<.5:
        inp,_=cell(m,*(d['c']+md*t))
        if inp: miss=0; edge=t
        else:
            miss+=1
            if miss>1: break
        t+=step
    ok=0; t=0.
    while t<=edge+.3/SC:
        for off in np.linspace(-strip,strip,5):
            inp,cl=cell(m,*(d['c']+md*t+nrm*off/SC))
            if inp and not cl: ok+=1
        t+=step
    return edge*SC,ok
def arc_clear(m,th,Hin,Hout,ai,ao,w=1.2):
    """the camera's corner arc (quadratic Bezier arrival-point -> centre -> departure-point) and a 1.2 strip around it must be free of shrines/trees"""
    d=M[m]; c=d['c']; E=c+model_dir(th,-Hin)*max(ai-.5,1.6)/SC; S=c+model_dir(th,Hout)*max(ao-.5,1.6)/SC
    for t in np.linspace(0,1,15):
        p=(1-t)**2*E+2*(1-t)*t*c+t**2*S
        for dx,dz in ((0,0),(w/SC,0),(-w/SC,0),(0,w/SC),(0,-w/SC)):
            if not cell(m,p[0]+dx,p[1]+dz)[1]: return False
    return True
def pick_yaw(m,Hin,Hout,dec):
    """yaw that puts the shrine/tree side of the spire on the outside of the corner; among all yaws whose arms reach >=2.2 and whose corner arc (camera line +-w) is clear, take the one where the 4.4-wide bridge ends cross the fewest shrine/fence/tree cells (ties: smallest turn)"""
    bd=M[m]['decor']; base=np.arctan2(dec[0],dec[2])-np.arctan2(bd[0],bd[1])
    for w in (1.2,.8,.5):
        best=None
        for dl in np.radians(np.arange(-180,181,3)):
            th=base+dl; ai=ao=9.; ci=co=0
            if Hin is not None: ai,ci=arm(m,th,-Hin)   # arrival arm points back toward the bridge we came in on
            if Hout is not None: ao,co=arm(m,th,Hout)
            if ai<2.2 or ao<2.2: continue
            if Hin is not None and Hout is not None and not arc_clear(m,th,Hin,Hout,ai,ao,w): continue
            key=(ci+co,abs(dl))
            if best is None or key<best[0]: best=(key,th,ai,ao)
        if best: print('  ',m,'corner clearance',w,'| obstacle cells under bridge ends:',best[0][0]); return best[1],best[2],best[3]
    raise SystemExit('no usable yaw for '+m)
perp=lambda h: np.array([-h[2],0,h[0]])
ST=[]
for k,m in enumerate(ORDER):
    Hin=H[k-1] if k>0 else None; Hout=H[k] if k<NB else None
    dec=(Hin-Hout) if (Hin is not None and Hout is not None) else (-H[0] if k==0 else perp(H[-1])*(1 if k%2 else -1))
    dec=dec/np.linalg.norm(dec); th,ai,ao=pick_yaw(m,Hin,Hout,dec)
    ST.append(dict(m=m,theta=th,flags=(0 if Hin is None else arm(m,th,-Hin)[1], 0 if Hout is None else arm(m,th,Hout)[1]),ain=max(ai-.5,1.6) if Hin is not None else 0,aout=max(ao-.5,1.6) if Hout is not None else 0))
# ---- chain the stations and bridges
C=[np.array([0.,0.,10.])]; SEGS=[]; PATH=[C[0].copy()]; ABUT=[]; LAN=[]
for k in range(NB):
    st=ST[k]; S=C[k]+H[k]*st['aout']; S[1]=k*RISE
    PATH.append(S.copy()); yaw=-np.radians(ANG[k]); R=Ry(yaw)
    O=S-R@np.array([0,0,.5*BS]); O[1]=S[1]-YE*BS+RISE/2; SEGS.append((O,yaw))
    for zl in np.linspace(.5,-.5,21)[1:]: PATH.append(O+R@np.array([0,ydeck(zl)*BS-zl*RISE,zl*BS]))
    E=S+H[k]*BS; E[1]=S[1]+RISE; nx=ST[k+1]; Cn=E+H[k]*nx['ain']; C.append(Cn)
    if k<NB-1:
        Sn=Cn+H[k+1]*ST[k+1]['aout']
        for t in np.arange(1,8)/8.: PATH.append((1-t)**2*E+2*(1-t)*t*Cn+t**2*Sn)
        PATH[-1][1]=E[1]
    else: PATH.append(Cn.copy())
    for end,Hh,t0 in ((S,H[k],'out'),(E,H[k],'in')): ABUT.append([round(float(v),2) for v in end]+[round(float(yaw),4),1 if t0=='out' else -1])
PATH.append(C[-1]+H[-1]*12)
PATH=np.array(PATH); _L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(PATH,axis=0),axis=1))]; LEN=_L[-1]
uEnd=float(_L[len(PATH)-2]/LEN)
def P(u): s=np.clip(u,0,1)*LEN; return np.array([np.interp(s,_L,PATH[:,i]) for i in range(3)])
def TG(u): a=P(max(0,u-.006)); b=P(min(1,u+.006)); d=b-a; d[1]*=.4; return d/np.linalg.norm(d)
def RIGHT(u): t=TG(u); r=np.array([-t[2],0,t[0]]); return r/np.linalg.norm(r)
PIL=[]
for k,st in enumerate(ST):
    m=st['m']; d=M[m]; th=st['theta']; ctr=Ry(th)@np.array([d['c'][0],0,d['c'][1]])*SC; pos=C[k]-ctr; pos[1]=k*RISE-d['h']*SC
    PIL.append([m]+[round(float(v),2) for v in pos]+[round(float(th),4),SC])
cyc=['pillarA','pillarC','pillarB']
def yaw_to(f): return np.arctan2(f[0],f[2])
for j,u in enumerate([.08,.25,.40,.55,.70,.85]):
    p=P(u); r=RIGHT(u); side=(1 if j%2==0 else -1)*(54+4*(j%3)); m=cyc[(j+1)%3]
    pos=p+r*side; pos=np.array([pos[0],p[1]+(-4+3*(j%3))-.74*FAR_SC,pos[2]]); f=(p-(TG(u)*40))-pos; f[1]=0
    PIL.append([m]+[round(float(v),2) for v in pos]+[round(float(yaw_to(f/np.linalg.norm(f))),4),FAR_SC])
CAS_SC=62.0; hN=H[-1]; cp=C[-1]+hN*40.3; CAS=[round(float(cp[0]),2),round(float(C[-1][1]-.46*CAS_SC),2),round(float(cp[2]),2),round(float(np.arctan2(-hN[0],-hN[2])),4),CAS_SC]
# stone lanterns at every bridgehead (two per end, outside the posts)
for k in range(NB):
    S=C[k]+H[k]*ST[k]['aout']; S[1]=k*RISE; E=S+H[k]*BS; E[1]=S[1]+RISE
    for end,sg in ((S,1),(E,-1)):
        kk=k if sg==1 else k+1
        for sd in (-1,1):
            q=end-H[k]*sg*1.9+perp(H[k])*sd*3.5
            v=q-np.array(PIL[kk][1:4]); v[1]=0; mx,mz=(Ry(-PIL[kk][4])@v/SC)[[0,2]]; inp,cl=cell(ST[kk]['m'],mx,mz)
            if inp and not cl: continue          # would stand inside a shrine / tree / fence footprint
            LAN.append([round(float(q[0]),2),round(float(end[1]),2),round(float(q[2]),2)])
def export():
    f=lambda a:[round(float(x),2) for x in a]
    return dict(path=[f(p) for p in PATH],segs=[f(O)+[round(float(y),4),0] for (O,y) in SEGS],pil=PIL,cas=CAS,bs=BS,rise=RISE,uEnd=round(uEnd,4),
      land=[f(c) for c in C],abut=ABUT,lan=LAN)
if __name__=='__main__':
    W=export(); json.dump(W,open(os.path.join(HERE,'world-attached.json'),'w'),separators=(',',':'))
    print('LEN',round(LEN,1),'uEnd',W['uEnd'],'pts',len(PATH)); 
    for k,s in enumerate(ST): print(k,s['m'],'yaw deg',round(float(np.degrees(s['theta'])),1),'arm in/out',round(s['ain'],2),round(s['aout'],2),'obstacle cells in/out',s['flags'],'centre',np.round(C[k],1))
