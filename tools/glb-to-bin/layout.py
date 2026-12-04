import numpy as np, json
BS=22.0; NB=5; RISE=4.0
DECK=np.array([[0,.0358],[.1,.0375],[.2,.0425],[.3,.0535],[.4,.0705],[.45,.0716],[.5,.0716]])
YE=.0716
ANG=[35,-35,35,-35,35]            # bridge headings, degrees from straight ahead (-z); + turns toward +x
STAIR_RISE=6.0; STAIR_RUN=9.0; NSTEP=20; TREAD=STAIR_RUN/NSTEP; RISER=STAIR_RISE/NSTEP
def Ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def Rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ydeck(z): return np.interp(abs(z),DECK[:,0],DECK[:,1])
def hv(a): a=np.radians(a); return np.array([np.sin(a),0,-np.cos(a)])
H=[hv(a) for a in ANG]
SEGS=[];PATH=[];LAND=[];STAIRS=[]
cur=np.array([0.,0.,10.]); LAND.append(cur.copy()); PATH.append(cur.copy())
cur=cur+H[0]*4; PATH.append(cur.copy())
pitch=np.arcsin(RISE/BS)
for k in range(NB):
    h=H[k]; yaw=-np.radians(ANG[k]); R=Ry(yaw)@Rx(pitch)
    O=cur-R@np.array([0,YE*BS,.5*BS]); SEGS.append((O,yaw,pitch))
    for zl in np.linspace(.5,-.5,21)[1:]: PATH.append(O+R@np.array([0,ydeck(zl)*BS,zl*BS]))
    end=O+R@np.array([0,YE*BS,-.5*BS])
    if k<NB-1:
        C=end+h*3.0; PATH.append(C.copy()); LAND.append(C.copy())
        hn=H[k+1]; s0=C+hn*3.5; PATH.append(s0.copy()); STAIRS.append((s0.copy(),hn.copy()))
        for i in range(NSTEP): PATH.append(s0+hn*(i+.5)*TREAD+np.array([0,(i+1)*RISER,0]))
        T=s0+hn*STAIR_RUN+np.array([0,STAIR_RISE,0]); cur=T+hn*2.5; PATH.append(cur.copy())
    else:
        C=end+h*4.0; LAND.append(C.copy()); PATH.append(C.copy()); PATH.append(C+h*12)
PATH=np.array(PATH)
_L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(PATH,axis=0),axis=1))]; LEN=_L[-1]
def P(u):
    s=np.clip(u,0,1)*LEN; return np.array([np.interp(s,_L,PATH[:,i]) for i in range(3)])
def TG(u):
    a=P(max(0,u-.006)); b=P(min(1,u+.006)); d=b-a; d[1]*=.4; return d/np.linalg.norm(d)
def RIGHT(u):
    t=TG(u); r=np.array([-t[2],0,t[0]]); return r/np.linalg.norm(r)
def yaw_to(f): return np.arctan2(f[0],f[2])
cyc=['pillarA','pillarC','pillarB']
PIL=[]
for k,C in enumerate(LAND):
    if k==0: out=-H[0]; off=13
    elif k==len(LAND)-1: out=np.array([-H[-1][2],0,H[-1][0]])*(1 if k%2 else -1); off=15
    else: out=H[k-1]-H[k]; off=11
    out=out/np.linalg.norm(out); m=cyc[k%3]; sc=34.0; pos=C+out*off; pos=np.array([pos[0],C[1]-.74*sc,pos[2]])
    back=(C-(H[k-1] if k>0 else H[0])*20)-pos; back[1]=0; PIL.append((m,pos,yaw_to(back/np.linalg.norm(back)),sc))
for j,u in enumerate([.08,.25,.40,.55,.70,.85]):
    p=P(u); r=RIGHT(u); side=(1 if j%2==0 else -1)*(52+4*(j%3)); m=cyc[(j+1)%3]; sc=48.0
    pos=p+r*side; pos=np.array([pos[0],p[1]+(-4+3*(j%3))-.74*sc,pos[2]])
    f=(p-(TG(u)*40))-pos; f[1]=0; PIL.append((m,pos,yaw_to(f/np.linalg.norm(f)),sc))
_e=PATH[-1]; _h=H[-1]
CAS_SC=62.0
CASTLE=(np.array([_e[0],_e[1]-.46*CAS_SC,_e[2]])+_h*(.36*CAS_SC+6),np.arctan2(-_h[0],-_h[2]),CAS_SC)
MODELS={'castle':'0a8d57f3','bridge':'42d19fb4','pillarA':'875c4581','pillarB':'ee66c06c','pillarC':'fa11b77b'}
def instances(model):
    if model=='bridge': return [(O,yaw,BS,pit) for (O,yaw,pit) in SEGS]
    if model=='castle': return [(CASTLE[0],CASTLE[1],CASTLE[2],0.0)]
    return [(p,y,s,0.0) for (m,p,y,s) in PIL if m==model]
def cams(n=70):
    out=[]
    for u in np.linspace(0,.92,n):
        c=P(u)+np.array([0,1.75,0]); f=TG(u); r=RIGHT(u)
        for off in ([0,0,0],[0,.9,0],[0,-.3,0],list(r*1.5),list(-r*1.5)): out.append((c+np.array(off),f))
    return out
def export():
    f=lambda a:[round(float(x),2) for x in a]
    return dict(path=[f(p) for p in PATH],segs=[f(O)+[round(float(y),4),round(float(p),4)] for (O,y,p) in SEGS],
     pil=[[m]+f(p)+[round(float(y),4),s] for (m,p,y,s) in PIL],cas=f(CASTLE[0])+[round(float(CASTLE[1]),4),CAS_SC],bs=BS,
     land=[f(c) for c in LAND],stairs=[f(s)+[round(float(h[0]),4),round(float(h[2]),4)] for (s,h) in STAIRS],
     st=dict(n=NSTEP,tread=TREAD,riser=RISER))
if __name__=='__main__':
    print('len',round(LEN,1),'path pts',len(PATH),'seg',len(SEGS),'pil',len(PIL)); print('start',np.round(PATH[0],1),'end',np.round(PATH[-1],1),'castle',np.round(CASTLE[0],1))
    json.dump(export(),open('./world.json','w'))
    for m,p,y,s in PIL: print(m,np.round(p,1))
