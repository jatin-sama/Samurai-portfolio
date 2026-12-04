import sys,json,numpy as np
from world import *
from scipy.spatial import cKDTree
W=json.load(open(sys.argv[1])); SCx=46.
parts=[]
for k,r in enumerate(W['pil'][:6]):
    P=place_pillar(r[0],r[1:4],r[4],r[5])
    cuts=W.get('cut',[[]]*6)[k] if 'cut' in W else []
    if cuts:
        loc=(P-np.array(r[1:4]))@Ry(r[4])     # = Ry(-yaw) applied (row-vector form)
        keep=np.ones(len(P),bool)
        for c in cuts:
            cx,cz,ux,uz,hl,hw,y0,y1=[v*SCx if i in(0,1,4,5,6,7) else v for i,v in enumerate(c)]
            dx=loc[:,0]-cx; dz=loc[:,2]-cz; al=dx*ux+dz*uz; sd=-dx*uz+dz*ux
            keep&=~((np.abs(al)<hl)&(np.abs(sd)<hw)&(loc[:,1]>y0)&(loc[:,1]<y1))
        print('pil',k,'cut removed',int((~keep).sum()),'of',len(P)); P=P[keep]
    parts.append(('pil%d'%k,P))
for k,r in enumerate(W['segs']): parts.append(('bridge%d'%k,place_bridge(r,W['bs'],W['rise'])))
names=[n for n,p in parts]; allp=np.vstack([p for n,p in parts]); lab=np.concatenate([[i]*len(p) for i,(n,p) in enumerate(parts)])
tree=cKDTree(allp[:,[0,2]]); path,L=catmull(W['path']); uEnd=W['uEnd']; bad=[]
for i,p in enumerate(path):
    u=L[i]/L[-1]
    if u>uEnd+.001: break
    ids=tree.query_ball_point([p[0],p[2]],0.7)
    if not ids: continue
    q=allp[ids]; dy=q[:,1]-p[1]; m=(dy>0.30)&(dy<2.3)
    if m.any():
        hd=np.hypot(q[m,0]-p[0],q[m,2]-p[2]); bad.append((u,p,int(m.sum()),float(hd.min()),sorted(set(names[j] for j in lab[np.array(ids)[m]]))))
print('path samples',len(path),'blocked',len(bad))
g=[];cur=None
for b in bad:
    if cur and b[0]-cur[-1][0]<0.004: cur.append(b)
    else: cur=[b]; g.append(cur)
for c in g: print('u %.3f-%.3f at (%.1f,%.1f,%.1f) n=%d mind=%.2f %s'%(c[0][0],c[-1][0],*c[0][1],len(c),min(x[3] for x in c),c[0][4]))
