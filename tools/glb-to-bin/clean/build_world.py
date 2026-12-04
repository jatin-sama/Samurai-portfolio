import pickle,json,math,numpy as np
import clear
from clear import hv,rin,rout,Map,CS,X0,Z0
SOL=pickle.load(open('sol3.pkl','rb'))
SC=46.; BS=22.; RISE=7.; ANG=[35,-35,35,-35,35]; H=[hv(a) for a in ANG]
FYH={'exp-pillar-a':.737,'exp-pillar-b':.698,'exp-pillar-c':.761}; NAME={'exp-pillar-a':'pillarA','exp-pillar-b':'pillarB','exp-pillar-c':'pillarC'}
DECK=np.array([[0,.0358],[.1,.0375],[.2,.0425],[.3,.0535],[.4,.0705],[.45,.0716],[.5,.0716]]); YE=.0716
def ydeck(z): return np.interp(abs(z),DECK[:,0],DECK[:,1])
def Ry3(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
NOTCH_IN={1,3}
PLAN=[('B_start',0),('A_mid2',0),('C_rev',0),('A_mid2',0),('C_rev',1),('B_end',0)]
def get(nm,i): key,out=SOL[nm]; r=out[i]; return key,r   # (score,th,e,x,P,mt)
st=[]
for nm,i in PLAN:
    key,r=get(nm,i); st.append(dict(key=key,th=r[1],e=r[2],x=r[3],P=r[4],m=Map(key),nm=nm))
# ---- chain
pos=[None]*6; S=[None]*5; E=[None]*5; WP=[None]*6
s0=st[0]; pos[0]=np.array([0.,10.])-rout(s0['th'],s0['P'][0]); S[0]=pos[0]+rout(s0['th'],s0['x'])
for k in range(5):
    E[k]=S[k]+H[k]*BS
    n=st[k+1]; pos[k+1]=E[k]-rout(n['th'],n['e'])
    if k+1<5: S[k+1]=pos[k+1]+rout(n['th'],n['x'])
for k in range(6): WP[k]=np.array([pos[k]+rout(st[k]['th'],p) for p in st[k]['P']])
# ---- path
def thin(P,step=.8):
    keep=[0]
    for i in range(1,len(P)-1):
        if np.linalg.norm(P[i]-P[keep[-1]])>=step: keep.append(i)
    keep.append(len(P)-1); return P[keep]
PATH=[]; SEGS=[]; ABUT=[]; C=[]
def add(p):
    p=np.array(p,float)
    if PATH and np.linalg.norm(p-PATH[-1])<.35: return
    PATH.append(p)
for k in range(6):
    Q=thin(WP[k]); y=k*RISE
    for q in Q: add([q[0],y,q[1]])
    C.append(np.array([WP[k][len(WP[k])//2][0],y,WP[k][len(WP[k])//2][1]]))
    if k<5:
        yaw=-np.radians(ANG[k]); R=Ry3(yaw); Sv=np.array([S[k][0],y,S[k][1]]); O=Sv-R@np.array([0,0,.5*BS]); O[1]=Sv[1]-YE*BS+RISE/2; SEGS.append((O,yaw))
        for zl in np.linspace(.5,-.5,21)[1:-1]: add(O+R@np.array([0,ydeck(zl)*BS-zl*RISE,zl*BS]))
        Ev=np.array([E[k][0],y+RISE,E[k][1]])
        ABUT.append([*Sv,yaw,1]); ABUT.append([*Ev,yaw,-1])
stop=PATH[-1].copy(); hN=np.array([H[-1][0],0,H[-1][1]]); PATH.append(stop+hN*12)
PATH=np.array(PATH); Ls=np.r_[0,np.cumsum(np.linalg.norm(np.diff(PATH,axis=0),axis=1))]; LEN=Ls[-1]; uEnd=Ls[len(PATH)-2]/LEN
def P(u): s=np.clip(u,0,1)*LEN; return np.array([np.interp(s,Ls,PATH[:,i]) for i in range(3)])
def TG(u): a=P(max(0,u-.006)); b=P(min(1,u+.006)); d=b-a; d[1]*=.4; return d/np.linalg.norm(d)
def RIGHT(u): t=TG(u); r=np.array([-t[2],0,t[0]]); return r/np.linalg.norm(r)
# ---- pillars
PIL=[]
for k in range(6):
    s=st[k]; fy=FYH[s['key']]*SC; PIL.append([NAME[s['key']],round(float(pos[k][0]),2),round(float(k*RISE-fy),2),round(float(pos[k][1]),2),round(float(s['th']),4),SC])
cyc=['pillarA','pillarC','pillarB']; FAR_SC=48.
for j,u in enumerate([.08,.25,.40,.55,.70,.85]):
    p=P(u); r=RIGHT(u); side=(1 if j%2==0 else -1)*(54+4*(j%3)); m=cyc[(j+1)%3]
    q=p+r*side; q=np.array([q[0],p[1]+(-4+3*(j%3))-.74*FAR_SC,q[2]]); f=(p-TG(u)*40)-q; f[1]=0; f/=np.linalg.norm(f)
    PIL.append([m]+[round(float(v),2) for v in q]+[round(float(math.atan2(f[0],f[2])),4),FAR_SC])
CAS_SC=62.; cp=np.array([stop[0],0,stop[2]])+hN*40.3
CAS=[round(float(cp[0]),2),round(float(stop[1]-.46*CAS_SC),2),round(float(cp[2]),2),round(float(math.atan2(-hN[0],-hN[2])),4),CAS_SC]

# ---- side mountains: pure scenery far off the walk (no path), alternate sides
MNT=[]
for j,(u,m) in enumerate([(.13,'pillarB'),(.37,'pillarA'),(.62,'pillarC'),(.86,'pillarB')]):
    p=P(u); r=RIGHT(u); side=(1 if j%2==0 else -1); lat=side*(108+9*j); sc_=86+9*j
    q=p+r*lat; y=p[1]-.60*sc_+4*j; f=(p+TG(u)*10)-q; f[1]=0
    MNT.append([m,round(float(q[0]),2),round(float(y),2),round(float(q[2]),2),round(float(math.atan2(f[0],f[2])+ (0.6 if j%2 else -0.6)),4),float(sc_)])

# ---- story props: chapter points (one per lantern), floating chapter signs and hidden spirit lights, all checked clear of geometry
from scipy.spatial import cKDTree
from world import place_pillar,place_bridge
geo=[]
for k,r in enumerate(PIL[:6]): geo.append(place_pillar(r[0],r[1:4],r[4],r[5])[::4])
for (O,yaw) in SEGS: geo.append(place_bridge([O[0],O[1],O[2],yaw],BS,RISE)[::3])
GEO=np.vstack(geo); KD=cKDTree(GEO)
def clearance(q): return KD.query(q)[0]
def nearest_u(p):
    i=int(np.argmin(np.linalg.norm(PATH[:,[0,2]]-p[[0,2]],axis=1)+np.abs(PATH[:,1]-p[1])*.5)); return Ls[i]/LEN
CP=[]
for k in range(5):
    O=SEGS[k][0]; CP.append(np.array([O[0],O[1]+ydeck(0)*BS,O[2]])); CP.append(C[k+1])
CP=[np.array(c) for c in CP]
import os
if os.path.exists('chap_alt.json'):      # dwell where the view ahead is open (not hard up against a torii / shrine)
    alt=json.load(open('chap_alt.json')); CP=[P(a[2]) for a in alt]

SG=[];side0=1
for i,cpnt in enumerate(CP):
    u=nearest_u(cpnt); p=P(u); t=TG(u); r=RIGHT(u); best=None
    for sd in ((side0,-side0)):
        for L in (3.8,4.6,5.6,6.8):
            for ahead in (5,7,9,11):
                for h in (2.2,2.9,3.6):
                    q=p+r*sd*L+t*ahead+np.array([0,h,0]); cl=clearance(q)
                    pc=P(min(1,u+ahead/LEN)); 
                    if cl<3.0: continue
                    sc_=cl-.35*L-.1*abs(h-2.9)+(.4 if sd==side0 else 0)
                    if best is None or sc_>best[0]: best=(sc_,q)
    if best is None: print('no clear sign spot for chapter',i); q=p+r*5+t*7+np.array([0,3,0]); best=(0,q)
    SG.append([round(float(v),2) for v in best[1]]); side0=-side0
WS=[]
for j,uu in enumerate([.2,.37,.53,.7,.86]):
    p=P(uu); r=RIGHT(uu); t=TG(uu); done=None
    for sd in ((1,-1) if j%2==0 else (-1,1)):
        for L in (9,12,15,18):
            for h in (1.5,3,4.5):
                q=p+r*sd*L+np.array([0,h,0])+t*(2*j%5-2)
                if clearance(q)>=3.5: done=q;break
            if done is not None: break
        if done is not None: break
    if done is None: print('no wisp spot',j); done=p+r*12+np.array([0,3,0])
    WS.append([round(float(v),2) for v in done])
CPJ=[[round(float(v),2) for v in c] for c in CP]

# ---- stone tablets (boulder stele on a pillar) flanking each bridge end; dwell points on the last metres of each bridge
LEs=[nearest_u(np.array([E[k][0],(k+1)*RISE,E[k][1]]))*LEN for k in range(5)]
CPD=[]
for k in range(5):
    for d_ in (8.6,4.2): CPD.append(P((LEs[k]-d_)/LEN))
CP=CPD
CPJ=[[round(float(v),2) for v in c] for c in CP]
def perp3(h): return np.array([-h[1],0,h[0]])
TB=[];TC=[]
PTH=PATH[:,[0,2]]
for k in range(10):
    s=k//2; Hh=H[s]; h3=np.array([Hh[0],0,Hh[1]]); r3=perp3(Hh); Ev=np.array([E[s][0],(s+1)*RISE,E[s][1]]); side=-1 if k%2==0 else 1
    cam=CP[k]+np.array([0,1.7,0]); best=None
    why={'cl':0,'path':0,'near':0,'dist':0,'los':0}
    for CFG in (((-4,-2,0,2,4,6,8),(4.6,5.4,6.2,7.0,8.0,9.5),(-1.2,-.4,.3,1.0,1.8),2.5,13.0),((-8,-5,-3,0,3,6,9,12),(4.6,5.4,6.2,7.0,8.0,9.5,11,13),(-3,-1.2,-.4,.3,1.0,1.8,3),2.2,15.5)):
        if best is not None: break
        for a_ in CFG[0]:
            for L_ in CFG[1]:
                for dy in CFG[2]:
                        top=Ev+h3*a_+r3*side*L_; top[1]=Ev[1]+dy; cen=top+np.array([0,1.65,0])
                        cl=clearance(cen)
                        if cl<CFG[3]: why['cl']+=1; continue
                        if np.min(np.linalg.norm(PTH-top[[0,2]],axis=1))<3.4: why['path']+=1; continue
                        if any(np.linalg.norm(cen-np.array(t[:3])-np.array([0,1.65,0]))<6.5 for t in TB): why['near']+=1; continue
                        dcam=np.linalg.norm(cen-cam)
                        if dcam<4.8 or dcam>CFG[4]: why['dist']+=1; continue
                        ok=True
                        for f_ in np.linspace(.08,.82,12):
                            if clearance(cam+(cen-cam)*f_)<.8: ok=False;break
                        if not ok: why['los']+=1; continue
                        ids=KD.query_ball_point(np.array([top[0],0,top[2]]),1.05) if False else None
                        # ground below the plinth
                        hs=KD.query_ball_point(top,60.0)
                        g=None
                        if hs:
                            q=GEO[hs]; m=(np.hypot(q[:,0]-top[0],q[:,2]-top[2])<1.0)&(q[:,1]<top[1]-.3)&(q[:,1]>top[1]-44)
                            if m.any(): g=float(q[m,1].max())
                        Hp=(top[1]-g+.35) if g is not None else 26.0
                        score=-abs(dcam-7.6)*.7+min(cl,5)*.5-abs(a_)*.12-(0 if g is not None else 1.2)
                        if best is None or score>best[0]: best=(score,top.copy(),g,Hp,dcam)
    if best is None: print('NO tablet spot for chapter',k,why); top=Ev+h3*1.5+r3*side*5.5; top[1]=Ev[1]; best=(0,top,None,26.0,8.0)
    top=best[1]; eye=cam; yaw=math.atan2(eye[0]-top[0],eye[2]-top[2])
    TB.append([round(float(top[0]),2),round(float(top[1]),2),round(float(top[2]),2),round(float(yaw),4),round(float(best[3]),2)]); print('tablet',k,'dist %.1f'%best[4],'pillar %.1f'%best[3],'ground' if best[2] is not None else 'mist')

# ---- tablets planted on the ground: stones 1 and 2 at the spots marked in the review screenshots (the floor in front of the far fence, right of the torii), stone 3 at the foot of the spire-C torii leg
from scipy import ndimage as ndi
TORII={'pillarA':[(5.1,-4.5),(3.9,-9.0)],'pillarC':[(2.1,-2.3),(6.9,-2.3)]}
MARK={1:(12.2,-10.9),3:(17.8,-13.9)}          # where the marker arrows land (spire-local, traced from the screenshots)
TB3=[];TBK=[];STONE_CUT={}
def find_dwell(c2,gy,samp):
    cen3=np.array([c2[0],gy+1.5,c2[1]]); bestd=None
    for (sl,pw) in samp:
        eye=np.array([pw[0],gy+1.7,pw[1]]); dcam=np.linalg.norm(cen3-eye)
        if dcam<4.6 or dcam>11.8: continue
        if any(clearance(eye+(cen3-eye)*f_)<.7 for f_ in np.linspace(.08,.8,12)): continue
        sc_=-sl*.18-abs(dcam-7.5)*.45
        if bestd is None or sc_>bestd[0]: bestd=(sc_,eye.copy(),dcam)
    return bestd
for s in (1,3,4):
    row=PIL[s]; mdl=row[0]; th=row[4]; pos2=np.array([row[1],row[3]]); gy=s*RISE; k=2*(s-1)+1; best=None
    def toW(l): return pos2+rout(th,np.array(l))
    wp=WP[s]; seg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(wp,axis=0),axis=1))]; samp=[(seg[i],wp[i]) for i in range(0,len(wp),2) if seg[i]<14]
    if s in MARK:
        m=st[s]['m']; n_=m.n; pm=np.zeros((n_,n_),bool)
        for p_ in st[s]['P']:
            ii,jj=m.ij(p_)
            if 0<=ii<n_ and 0<=jj<n_: pm[ii,jj]=True
        Dp=ndi.distance_transform_edt(~pm)*CS
        for (d_,dt_,v_,dp_) in ((1.4,.3,.8,2.0),(1.45,.8,.9,2.1),(1.4,.6,.7,2.0)):
            ok=m.pl&(m.D>=d_)&(m.DT>=dt_)&(m.V>=v_)&(Dp>=dp_)
            ii,jj=np.nonzero(ok)
            if len(ii)==0: continue
            pts=np.c_[X0+ii*CS,Z0+jj*CS]; order=np.argsort(np.linalg.norm(pts-np.array(MARK[s]),axis=1))
            for q_ in order[:60]:
                c2=toW(pts[q_]); 
                if any(np.linalg.norm(c2-np.array([t[0],t[2]]))<6 for t in TB3): continue
                dw=find_dwell(c2,gy,samp)
                if dw:
                    bx_=dict(c=np.array(pts[q_]),u=np.array([0.,1.]),hl=2.0,hw=1.8,stone=True)
                    if clear.cut_clash(m,[bx_]): bx_['hw']=1.25
                    if clear.cut_clash(m,[bx_]): bx_=None
                    best=(0,c2.copy(),dw[1],dw[2],(d_,dt_,v_,dp_),pts[q_]); STONE_CUT[s]=bx_; break
            if best: break
    else:
        legs=[toW(l) for l in TORII[mdl]]
        for li,Lw in enumerate(legs):
            Ow=legs[1-li]; ax=(Lw-Ow)/np.linalg.norm(Lw-Ow); nr=np.array([-ax[1],ax[0]])
            for A_ in (-1.6,-.8,0,.8,1.6,2.4,3.2,4.0):
                for N_ in (-6.0,-5.2,-4.4,-3.7,-3.0,-2.3,2.3,3.0,3.7,4.4,5.2,6.0):
                    c2=Lw+ax*A_+nr*N_; cen3=np.array([c2[0],gy+1.5,c2[1]])
                    hs=KD.query_ball_point(cen3,4.6); q=GEO[hs] if hs else np.zeros((0,3)); hd=np.hypot(q[:,0]-c2[0],q[:,2]-c2[1]) if len(q) else np.zeros(0)
                    if len(q) and ((hd<1.55)&(q[:,1]>gy+.7)&(q[:,1]<gy+4.2)).any(): continue
                    if not len(q) or ((hd<1.4)&(np.abs(q[:,1]-gy)<.3)).sum()<8: continue
                    if np.min(np.linalg.norm(PTH-c2,axis=1))<2.9: continue
                    if any(np.linalg.norm(c2-np.array([t[0],t[2]]))<6 for t in TB3): continue
                    dw=find_dwell(c2,gy,samp)
                    if not dw: continue
                    sc_=dw[0]+min(clearance(cen3+np.array([0,1.2,0])),4)*.3
                    if best is None or sc_>best[0]: best=(sc_,c2.copy(),dw[1],dw[2],li,None)
    if best is None: print('NO tablet spot for station',s,mdl); continue
    c2=best[1]; eye=best[2]; yaw=math.atan2(eye[0]-c2[0],eye[2]-c2[1])
    TB3.append([round(float(c2[0]),2),round(float(gy),2),round(float(c2[1]),2),round(float(yaw),4),0]); TBK.append(k)
    CP[k]=np.array([eye[0],gy,eye[2]])
    print('tablet station',s,mdl,'dist %.1f'%best[3],'local' if s in MARK else '',None if best[5] is None else np.round(best[5],1).tolist(),best[4])
CPJ=[[round(float(v),2) for v in c] for c in CP]
# ---- fence gates: cut boxes (spire-local, world scale) where the walking line meets thin rim fence
CUTS=[];GATES=[]
for k in range(6):
    s=st[k]; m=s['m']; Pl=s['P']; fy=FYH[s['key']]*SC
    boxes=clear.cut_boxes(m,Pl)
    if k in NOTCH_IN:      # rock ledge under the bridge end of this spire pokes through the deck: carve a short approach notch (hidden by the stone dock)
        e=s['e']; d0=Pl[min(3,len(Pl)-1)]-Pl[0]; d0=d0/np.linalg.norm(d0); c=e-d0*1.6
        boxes.append(dict(c=c,u=d0,hl=2.2,hw=1.9,notch=True))
    if STONE_CUT.get(k): boxes.append(STONE_CUT[k])
    CUTS.append([[round(float(b['c'][0]/SC),5),round(float(b['c'][1]/SC),5),round(float(b['u'][0]),4),round(float(b['u'][1]),4),round(float(b['hl']/SC),5),round(float(b['hw']/SC),5),round(float(((fy-2.2) if b.get('notch') else (fy+.05))/SC),5),round(float((fy+2.6)/SC),5)] for b in boxes])
    for b in boxes:
        if b.get('notch') or b.get('stone'): continue
        wc=pos[k]+rout(s['th'],b['c']); wu=rout(s['th'],b['u']); GATES.append([round(float(wc[0]),2),round(float(k*RISE),2),round(float(wc[1]),2),round(float(math.atan2(wu[0],wu[1])),4),round(float(b['hl']),2),round(float(b['hw']),2)])
# ---- lanterns beside bridge ends (skip if they would stand on a solid obstacle)
LAN=[]; perp=lambda h: np.array([-h[1],h[0]])
for k in range(5):
    for end,sg,kk in ((S[k],1,k),(E[k],-1,k+1)):
        yv=(k if sg==1 else k+1)*RISE
        for sd in (-1,1):
            q=end-H[k]*sg*1.9+perp(H[k])*sd*3.5
            loc=rin(st[kk]['th'],q-pos[kk]); mm=st[kk]['m']
            if (not mm.inpl(loc)) or mm.val(mm.D,loc)<.9 or mm.val(mm.DT,loc)<.7: continue
            LAN.append([round(float(q[0]),2),round(float(yv),2),round(float(q[1]),2)])
f2=lambda a:[round(float(x),2) for x in a]
W=dict(path=[f2(p) for p in PATH],segs=[f2(O)+[round(float(y),4),0] for (O,y) in SEGS],pil=PIL,cas=CAS,bs=BS,rise=RISE,uEnd=round(float(uEnd),4),
 land=[f2(c) for c in C],abut=[[round(float(v),2) for v in a[:3]]+[round(float(a[3]),4),a[4]] for a in ABUT],lan=LAN,cut=CUTS,gates=GATES,mnt=MNT,cp=CPJ,sg=SG,ws=WS,tb=TB3,tbk=TBK)
json.dump(W,open('world-clean.json','w'),separators=(',',':'))
print('LEN',round(LEN,1),'uEnd',W['uEnd'],'pts',len(PATH),'lanterns',len(LAN),'gates',len(GATES),'cuts per station',[len(c) for c in CUTS])
for k in range(6): print(k,st[k]['nm'],st[k]['key'][-1],'yaw',round(math.degrees(st[k]['th'])),'pos',np.round(pos[k],1))
