import json,numpy as np
from world import *
from scipy.spatial import cKDTree
W=json.load(open('world-clean.json')); SCx=46.
geo=[]
for k,r in enumerate(W['pil'][:6]):
    P=place_pillar(r[0],r[1:4],r[4],r[5])[::3]
    for c in W['cut'][k]:
        loc=(P-np.array(r[1:4]))@Ry(r[4]); cx,cz,ux,uz,hl,hw,y0,y1=[v*SCx if i in(0,1,4,5,6,7) else v for i,v in enumerate(c)]
        dx=loc[:,0]-cx; dz=loc[:,2]-cz; al=dx*ux+dz*uz; sd=-dx*uz+dz*ux
        P=P[~((np.abs(al)<hl)&(np.abs(sd)<hw)&(loc[:,1]>y0)&(loc[:,1]<y1))]
    geo.append(P)
NP=sum(len(g) for g in geo)
for r in W['segs']: geo.append(place_bridge(r,W['bs'],W['rise'])[::3])
G=np.vstack(geo); KD=cKDTree(G); print('geo pts',len(G),flush=True)
path,L=catmull(W['path'],); u=L/L[-1]; eye=path+np.array([0,1.7,0])
fwd=np.gradient(path,axis=0); fwd[:,1]*=.4; fwd/=np.linalg.norm(fwd,axis=1,keepdims=True)
def cone(i):
    ids=[q for q in KD.query_ball_point(eye[i],9.0) if q<NP]
    if not ids: return 9.
    v=G[ids]-eye[i]; dist=np.linalg.norm(v,axis=1); c=(v/np.maximum(dist,1e-6)[:,None])@fwd[i]; m=c>np.cos(np.radians(32))
    return float(dist[m].min()) if m.any() else 9.
step=max(1,int(len(path)/700))
score={}
for i in range(0,len(path),step):
    e,_=KD.query(eye[i]); score[i]=(float(e),cone(i))
pk=cKDTree(path); res=[]
for j,c in enumerate(W['cp']):
    _,i=pk.query(c); i=int(i); i0=min(score,key=lambda k:abs(k-i)); e0,c0=score[i0]
    win=[k for k in score if abs(L[k]-L[i0])<9]; best=max(win,key=lambda k:min(score[k][0],3.0)*1.0+min(score[k][1],9)*.7)
    print(j,'u=%.3f eye=%.2f cone=%.2f -> best u=%.3f eye=%.2f cone=%.2f'%(u[i0],e0,c0,u[best],*score[best]),flush=True); res.append((j,float(u[i0]),float(u[best])))
json.dump(res,open('chap_alt.json','w'))
vals=[v[0] for v in score.values()]; print('worst eye clearance along walk',round(min(vals),2))
