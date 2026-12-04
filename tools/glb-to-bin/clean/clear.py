import pickle,numpy as np,math,json,sys
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.interpolate import splprep,splev
OC=pickle.load(open('occ3.pkl','rb'))
CS=.2; X0=Z0=-14.
LMIN=7
def hv(a): a=math.radians(a); return np.array([math.sin(a),-math.cos(a)])
def rin(th,v): c,s=math.cos(th),math.sin(th); return np.array([c*v[0]-s*v[1], s*v[0]+c*v[1]])    # Ry(-th) on (x,z)
def rout(th,v): c,s=math.cos(th),math.sin(th); return np.array([c*v[0]+s*v[1], -s*v[0]+c*v[1]])  # Ry(th)
def disk(r):
    n=int(round(r/CS)); y,x=np.ogrid[-n:n+1,-n:n+1]; return (x*x+y*y)<=n*n
class Map:
    def __init__(s,key):
        d=OC[key]; s.key=key; s.pl=d['pl']; ob=d['ob']; s.fy=d['fy']; hf=d['hfull']
        s.S=ndi.binary_opening(ob,structure=disk(.5))          # fat solids: shrines, pavilion, rocks, trees
        s.S=ndi.binary_dilation(s.S,structure=disk(.2))&ob | s.S
        T0=ob&~s.S                                               # thin features
        s.V=ndi.distance_transform_edt(s.pl)*CS
        lab,nl=ndi.label(T0,structure=np.ones((3,3)))
        s.T=np.zeros_like(T0)
        for k in range(1,nl+1):
            comp=lab==k
            tallc=comp&(hf>2.6)          # posts / columns / torii legs: never slice them
            rail=comp&~ndi.binary_dilation(tallc,structure=disk(.2))     # low rails between them: may be opened as gates
            s.S|=ndi.binary_dilation(tallc,structure=disk(.2))&comp
            if rail.any() and (s.V[comp&s.pl].size and s.V[comp&s.pl].min()<=2.2 or (~s.pl[comp]).any()): s.T|=rail      # rim fence rails: may be cut open
            else: s.S|=rail                                                                       # interior small shrines etc: keep solid
        s.D=ndi.distance_transform_edt(~s.S)*CS
        s.low=d['low']&ndi.binary_dilation(s.pl,iterations=2)&(s.V<=1.8)      # low curb stones along the rim: opened together with the fence at the gates
        s.DT=ndi.distance_transform_edt(~(s.T|(s.low&~s.S)))*CS
        s.V=ndi.distance_transform_edt(s.pl)*CS; s.n=s.pl.shape[0]
    def ij(s,p): return int(round((p[0]-X0)/CS)),int(round((p[1]-Z0)/CS))
    def val(s,a,p):
        i,j=s.ij(p); return a[i,j] if 0<=i<s.n and 0<=j<s.n else 0.
    def inpl(s,p):
        i,j=s.ij(p); return 0<=i<s.n and 0<=j<s.n and bool(s.pl[i,j])
class Graph:
    def __init__(s,m,CLR,VC=.8):
        s.m=m; free=m.pl&(m.D>=CLR)&(m.V>=VC); sub=np.argwhere(free); s.sub=sub; mp=-np.ones(free.shape,int); mp[free]=np.arange(len(sub)); s.mp=mp
        R=[];C=[];Wt=[]
        for di,dj in ((1,0),(0,1),(1,1),(1,-1)):
            i2=sub[:,0]+di; j2=sub[:,1]+dj; ok=(i2>=0)&(i2<m.n)&(j2>=0)&(j2<m.n); k=np.nonzero(ok)[0]; t=mp[i2[k],j2[k]]; g=t>=0; kk=k[g]
            R.append(kk); C.append(t[g]); base=math.hypot(di,dj)*CS
            pen=1+.30*np.maximum(0,1.9-m.D[sub[kk,0],sub[kk,1]])+2.0*m.T[sub[kk,0],sub[kk,1]]
            Wt.append(base*pen)
        R=np.concatenate(R);C=np.concatenate(C);Wt=np.concatenate(Wt); G=coo_matrix((Wt,(R,C)),shape=(len(sub),)*2).tocsr(); s.G=G+G.T
    def node(s,p):
        i,j=s.m.ij(p); return s.mp[i,j] if 0<=i<s.m.n and 0<=j<s.m.n else -1
    def run(s,a):
        n=s.node(a); return None if n<0 else dijkstra(s.G,indices=n,return_predecessors=True)
    def trace(s,pred,a,b):
        sN=s.node(a); c=s.node(b); path=[]
        while c!=sN and c>=0: path.append(s.sub[c]); c=pred[c]
        path.append(s.sub[sN]); p=np.array(path[::-1],float); return np.c_[X0+p[:,0]*CS,Z0+p[:,1]*CS]
def lead_ok(m,e,d,CLR,length=4.0,start=.8):
    nrm=np.array([-d[1],d[0]])
    for t in np.arange(start,length+1e-6,.4):
        c=e+d*t
        if not m.inpl(c) or m.val(m.D,c)<CLR: return False
        for off in (-.9,.9):
            q=c+nrm*off
            if m.val(m.D,q)<CLR-.35: return False
            if t>=2.4 and not m.inpl(q): return False
    return True
def candidates(m,th,dw,sign,CLR,lipback=.4):
    d=rin(th,dw); out=[]
    ii,jj=np.nonzero(m.pl&(m.V<=CS*1.5)); pts=np.c_[X0+ii*CS,Z0+jj*CS]
    for b in pts[::2]:
        if sign>0:
            if m.inpl(b-d*.5): continue
            e=b-d*lipback; ld=d
        else:
            if m.inpl(b+d*.5): continue
            e=b+d*lipback; ld=-d
        if lead_ok(m,e,ld,CLR): out.append((e,ld))
    return out
def smooth(pts,n=70):
    keep=[0]
    for i in range(1,len(pts)):
        if np.linalg.norm(pts[i]-pts[keep[-1]])>=.8: keep.append(i)
    if keep[-1]!=len(pts)-1: keep.append(len(pts)-1)
    q=pts[keep]
    if len(q)<4: return np.c_[np.linspace(q[0,0],q[-1,0],n),np.linspace(q[0,1],q[-1,1],n)]
    tck,u=splprep([q[:,0],q[:,1]],s=.35*len(q),k=3); x,z=splev(np.linspace(0,1,n),tck); return np.c_[x,z]
def resample(P,step=.25):
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; s=np.arange(0,d[-1],step); s=np.r_[s,d[-1]]
    return np.c_[np.interp(s,d,P[:,0]),np.interp(s,d,P[:,1])]
def assemble(e,din,x,dout,gp,L=2.4):
    pts=[]
    if din is not None: pts+=[e+din*t for t in np.arange(0,L,.4)]
    if gp is not None: pts+=list(smooth(gp) if len(gp)>3 else gp)
    if dout is not None: pts+=[x-dout*t for t in np.arange(L-.4,-1e-6,-.4)]
    return resample(np.array(pts))
def metrics(m,P,L=2.4):
    D=np.array([m.val(m.D,p) for p in P]); V=np.array([m.val(m.V,p) for p in P]); T=np.array([m.val(m.DT,p)<1.4 for p in P])
    ang=np.unwrap(np.arctan2(np.diff(P[:,1]),np.diff(P[:,0]))); curv=np.abs(np.diff(ang))/.25 if len(ang)>1 else np.zeros(1)
    lead=int(L/.25)
    inner=V[lead:-lead] if len(V)>2*lead+2 else V
    return dict(minD=float(D.min()),minVin=float(inner.min()) if len(inner) else 9.,T=int(T.sum()),len=float(.25*len(P)),maxcurv=float(curv.max()),scenic=float(((D>1.3)&(D<3.6)).mean()))
def cut_boxes(m,P,thr=.8):
    DT=np.array([m.val(m.DT,p) for p in P]); idx=np.nonzero(DT<thr)[0]; boxes=[]
    if not len(idx): return boxes
    groups=[[idx[0]]]
    for i in idx[1:]:
        if i-groups[-1][-1]<=6: groups[-1].append(i)
        else: groups.append([i])
    for g in groups:
        a,b=P[g[0]],P[g[-1]]; u=b-a; ln=float(np.linalg.norm(u))
        if ln<1e-6: u=P[min(g[0]+1,len(P)-1)]-P[max(g[0]-1,0)]
        u=u/np.linalg.norm(u); boxes.append(dict(c=(a+b)/2,u=u,hl=ln/2+.8,hw=1.3))
    return boxes
def cut_clash(m,boxes):
    ii,jj=np.nonzero(m.S); pts=np.c_[X0+ii*CS,Z0+jj*CS]
    for b in boxes:
        d=pts-b['c']; al=d@b['u']; sd=-d[:,0]*b['u'][1]+d[:,1]*b['u'][0]
        if ((np.abs(al)<b['hl'])&(np.abs(sd)<b['hw']-.1)).any(): return True
    return False
def score(mt):
    return 3*min(mt['minD'],2.0)+min(mt['minVin'],1.5)-.03*mt['T']-.06*abs(mt['len']-11)+1.5*mt['scenic']
def search(key,din_w,dout_w,CLR=1.1,step=3,L=2.4,start_len=6.5,minD=.95,maxcurv=.55,top=12):
    m=Map(key); G=Graph(m,CLR); res=[]
    for th in np.radians(np.arange(-180,180,step)):
        if din_w is not None and dout_w is not None:
            E=candidates(m,th,din_w,+1,CLR); X=candidates(m,th,dout_w,-1,CLR)
            if not E or not X: continue
            din=rin(th,din_w); dout=rin(th,dout_w)
            for (e,ld) in E:
                a=e+ld*L; r=G.run(a)
                if r is None: continue
                dist,pred=r
                for (x,lo) in X:
                    b=x+lo*L; nb=G.node(b)
                    if nb<0 or not np.isfinite(dist[nb]) or dist[nb]>40: continue
                    gp=G.trace(pred,a,b); P=assemble(e,ld,x,-lo,gp,L); mt=metrics(m,P,L)
                    if mt['minD']<minD or mt['maxcurv']>maxcurv or mt['minVin']<.6 or mt['len']<LMIN or mt['len']>22: continue
                    res.append((score(mt),th,e,x,P,mt))
        elif dout_w is not None:      # start station: straight start walk to the exit
            X=candidates(m,th,dout_w,-1,CLR)
            for (x,lo) in X:
                ok=lead_ok(m,x,lo,CLR,length=start_len,start=.8)
                if not ok: continue
                st=x+lo*start_len; P=resample(np.array([x+lo*t for t in np.arange(start_len,-1e-6,-.4)]))
                mt=metrics(m,P,L); res.append((score(mt)+0,th,None,x,P,mt))
        else:                          # final station: entry then straight stop
            E=candidates(m,th,din_w,+1,CLR)
            for (e,ld) in E:
                if not lead_ok(m,e,ld,CLR,length=start_len,start=.8): continue
                P=resample(np.array([e+ld*t for t in np.arange(0,start_len+1e-6,.4)])); mt=metrics(m,P,L); res.append((score(mt),th,e,None,P,mt))
    res=[r for r in res if not cut_clash(m,cut_boxes(m,r[4]))]
    res.sort(key=lambda r:-r[0]); out=[]
    for r in res:      # diversity: distinct yaw (>=25 deg apart)
        if all(abs(((r[1]-o[1]+math.pi)%(2*math.pi))-math.pi)>math.radians(25) for o in out): out.append(r)
        if len(out)>=top: break
    return m,out
if __name__=='__main__':
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    cfg=[('B_mid','exp-pillar-b',hv(-35),hv(35)),('C_mid','exp-pillar-c',hv(35),hv(-35)),('B_start','exp-pillar-b',None,hv(35)),('C_end','exp-pillar-c',hv(35),None)]
    fig,axs=plt.subplots(4,3,figsize=(18,24)); sol={}
    for ci,(name,key,di,do) in enumerate(cfg):
        m,out=search(key,di,do); sol[name]=out
        print(name,len(out),[(round(r[0],1),round(math.degrees(r[1])),round(r[5]['minD'],2),round(r[5]['len'],1),r[5]['T']) for r in out[:6]])
        for k,r in enumerate(out[:3]):
            a=axs[ci,k]; n=m.n; img=np.zeros((n,n,3)); img[m.pl]=[.8,.92,.8]; img[m.T]=[.95,.75,.3]; img[m.S]=[.9,.25,.25]
            a.imshow(img.transpose(1,0,2),origin='lower',extent=[X0,X0+n*CS,Z0,Z0+n*CS]); a.set_xlim(-11,12); a.set_ylim(-9,8); P=r[4]; a.plot(P[:,0],P[:,1],'b-',lw=2); a.plot(P[0,0],P[0,1],'ko'); a.plot(P[-1,0],P[-1,1],'ks'); a.set_title('%s th=%d D=%.2f'%(name,round(math.degrees(r[1])),r[5]['minD'])); a.grid(True)
    plt.tight_layout(); plt.savefig('sol2.png',dpi=45); pickle.dump({k:[(r[0],r[1],r[2],r[3],r[4],r[5]) for r in v] for k,v in sol.items()},open('sol2.pkl','wb'))
