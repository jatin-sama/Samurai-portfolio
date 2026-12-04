import pickle,json,numpy as np
from scipy.spatial import cKDTree
M=pickle.load(open('meshes.pkl','rb'))
W=json.load(open('/home/claude/work/Samurai-portfolio-main/tools/glb-to-bin/world-attached.json'))
NM={'pillarA':'exp-pillar-a','pillarB':'exp-pillar-b','pillarC':'exp-pillar-c'}
def Ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def dens(p,t,maxe=0.12,scale=1.0):
    """add sample points on large triangles"""
    a,b,c=p[t[:,0]],p[t[:,1]],p[t[:,2]]
    e=np.maximum.reduce([np.linalg.norm(a-b,axis=1),np.linalg.norm(b-c,axis=1),np.linalg.norm(c-a,axis=1)])*scale
    big=np.nonzero(e>maxe)[0]; out=[p]
    for lam in [(1/3,1/3,1/3),(.5,.5,0),(0,.5,.5),(.5,0,.5),(.75,.125,.125),(.125,.75,.125),(.125,.125,.75)]:
        out.append(a[big]*lam[0]+b[big]*lam[1]+c[big]*lam[2])
    return np.vstack(out)
def place_pillar(name,pos,yaw,sc):
    H,p,t=M[NM[name]]; P=dens(p,t,.12/sc)
    return (P*sc)@Ry(yaw).T+np.array(pos)
def place_bridge(r,bs,rise):
    H,p,t=M['exp-bridge']; q=p.copy(); q[:,1]+=q[:,2]*(-rise/bs); P=dens(q,t,.12/bs)
    return (P*bs)@Ry(r[3]).T+np.array(r[:3])
def catmull(pts,n=4000):
    pts=np.array(pts); out=[]; tn=.5
    P=np.vstack([pts[0]-(pts[1]-pts[0]),pts,pts[-1]+(pts[-1]-pts[-2])]) # three.js extrapolates endpoints
    for i in range(len(pts)-1):
        x0,x1,x2,x3=P[i],P[i+1],P[i+2],P[i+3]
        c0=x1;c1=tn*(x2-x0);c2=-3*x1+3*x2-2*tn*(x2-x0)-tn*(x3-x1);c3=2*x1-2*x2+tn*(x2-x0)+tn*(x3-x1)
        for t in np.linspace(0,1,40,endpoint=False): out.append(c0+c1*t+c2*t*t+c3*t**3)
    out.append(pts[-1]); out=np.array(out)
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(out,axis=0),axis=1))]
    return out,L
def build(W):
    parts=[]
    for k,r in enumerate(W['pil']):
        parts.append(('pil%d'%k,place_pillar(r[0],r[1:4],r[4],r[5])))
    for k,r in enumerate(W['segs']):
        parts.append(('bridge%d'%k,place_bridge(r,W['bs'],W['rise'])))
    return parts
