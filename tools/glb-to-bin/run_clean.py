"""Rebuild the five exp-*.bin.gz for the CLEAN layout (clean/world-clean.json): visibility is solved from the new walk, spire yaws, far spires, mountains and castle,
and the 1024px source textures are enhanced to 2048 (Lanczos + unsharp + local contrast, with an albedo-derived relief added to the normal map)."""
import sys, glob, json, time, os, numpy as np, cv2
sys.path.insert(0,'.')
from glbio import load_glb
from convert import *
import vis2, layout as Lm
from PIL import Image
W=json.load(open('clean/world-clean.json'))
BSZ=22.0; PIT=float(np.arcsin(W['rise']/BSZ)); TEX=2048
# ---- cameras along the new walk (eye height 1.75, parallax offsets) -------------------------------------------------------------
path=np.array(W['path']); seg=np.linalg.norm(np.diff(path,axis=0),axis=1); Ls=np.r_[0,np.cumsum(seg)]; LEN=Ls[-1]
def Pu(u): s=np.clip(u,0,1)*LEN; return np.array([np.interp(s,Ls,path[:,i]) for i in range(3)])
def TGu(u): a=Pu(max(0,u-.006)); b=Pu(min(1,u+.006)); d=b-a; d[1]*=.4; return d/np.linalg.norm(d)
def cams(n=70):
    out=[]
    for u in np.linspace(0,W['uEnd'],n):
        c=Pu(u)+np.array([0,1.75,0]); f=TGu(u); r=np.array([-f[2],0,f[0]]); r/=np.linalg.norm(r)
        for off in ([0,0,0],[0,.9,0],[0,-.3,0],list(r*1.5),list(-r*1.5)): out.append((c+np.array(off),f))
    return out
Lm.cams=cams
KEY={'pillarA':'pillarA','pillarB':'pillarB','pillarC':'pillarC'}
def instances(model):
    if model=='bridge': return [(np.array(r[:3]),r[3],BSZ,PIT) for r in W['segs']]
    if model=='castle': c=W['cas']; return [(np.array(c[:3]),c[3],c[4],0.0)]
    out=[(np.array(r[1:4]),r[4],r[5],0.0) for r in W['pil'] if r[0]==model]
    out+=[(np.array(r[1:4]),r[4],r[5],0.0) for r in W.get('mnt',[]) if r[0]==model]
    return out
Lm.instances=instances
NAME={'castle':'exp-castle','bridge':'exp-bridge','pillarA':'exp-pillar-a','pillarB':'exp-pillar-b','pillarC':'exp-pillar-c'}
OUT='./out_clean'; os.makedirs(OUT,exist_ok=True)
def uv_mask(uv,idx_vis,size,dil):
    mask=np.zeros((size,size),np.uint8); pi=np.round(uv[idx_vis]*size*16).astype(np.int32)
    for t in pi: cv2.fillConvexPoly(mask,t.reshape(3,1,2),255,shift=4)
    return cv2.dilate(mask,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*dil+1,2*dil+1)))
def flatten(img,mask,fill_default):
    a=np.asarray(img).astype(np.float32); m=(mask>0)[...,None]
    if m.sum()==0: return img
    mean=(a*m).sum((0,1))/m.sum() if fill_default is None else np.array(fill_default,np.float32)
    blur=cv2.GaussianBlur(a*m,(0,0),36); w=cv2.GaussianBlur(m.astype(np.float32),(0,0),36)[...,None]
    low=np.where(w>1e-3,blur/np.maximum(w,1e-3),mean) if fill_default is None else np.broadcast_to(mean,a.shape)
    return Image.fromarray(np.clip(np.where(m,a,low),0,255).astype(np.uint8))
def enhance_base(img):
    a=np.asarray(img.convert('RGB')).astype(np.float32)
    up=cv2.resize(a,(TEX,TEX),interpolation=cv2.INTER_LANCZOS4)
    up=up+(up-cv2.GaussianBlur(up,(0,0),2.2))*.85                       # unsharp: crisp stone edges and wood grain
    u8=np.clip(up,0,255).astype(np.uint8); lab=cv2.cvtColor(u8,cv2.COLOR_RGB2LAB)
    lab[...,0]=cv2.createCLAHE(clipLimit=1.5,tileGridSize=(8,8)).apply(lab[...,0])   # local contrast
    out=cv2.cvtColor(lab,cv2.COLOR_LAB2RGB).astype(np.float32); g=out.mean(2,keepdims=True); out=g+(out-g)*1.08   # a touch more colour
    return Image.fromarray(np.clip(out,0,255).astype(np.uint8))
def enhance_normal(nimg,base_up):
    n=cv2.resize(np.asarray(nimg.convert('RGB')).astype(np.float32),(TEX,TEX),interpolation=cv2.INTER_CUBIC)/127.5-1
    h=cv2.GaussianBlur(cv2.cvtColor(np.asarray(base_up),cv2.COLOR_RGB2GRAY).astype(np.float32)/255,(0,0),1.1)
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8   # albedo luminance as a height cue: grout, cracks and carving catch the light
    n[...,0]-=2.2*gx; n[...,1]+=2.2*gy; n[...,2]=np.sqrt(np.maximum(1-n[...,0]**2-n[...,1]**2,.02))
    return Image.fromarray(np.clip((n/np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-6)*.5+.5)*255,0,255).astype(np.uint8))
def process(model):
    f=glob.glob(f'./glb/*{Lm.MODELS[model]}*.glb')[0]; m=load_glb(f); p,nor,uv,idx=m['pos'].astype(np.float64),m['nor'],m['uv'],m['idx']
    t0=time.time(); vis=vis2.visible_tris(p,idx.astype(np.int64),instances(model),400,n_cams=45)
    nvis=int(vis.sum()); ntot=len(idx)
    p2,t2=cluster_decimate(p,nor,uv,idx.astype(np.int64),vis,0.006)
    used=np.zeros(len(p2),bool); used[t2.ravel()]=True; remap=-np.ones(len(p2),np.int64); remap[used]=np.arange(used.sum()); t3=remap[t2]
    p3,n3,u3=p2[used],nor[used],uv[used]
    mask=uv_mask(uv,idx[vis],TEX,6); b_up=enhance_base(m['tex']['base']); base=flatten(b_up,mask,None); normal=flatten(enhance_normal(m['tex']['normal'],b_up),mask,(128,128,255))
    p4,n4,u4,t4=reorder(p3,n3,u3,t3)
    blob=encode(m,t4,p4,n4,u4,dict(model=NAME[model],tw=base.size[0],th=base.size[1]),base,normal,qbase=95,qnorm=90)
    open(f'{OUT}/{NAME[model]}.bin.gz','wb').write(blob)
    st=dict(model=NAME[model],tris_in=int(ntot),tris_visible=nvis,tris_out=int(len(t4)),verts_out=int(len(p4)),bytes=len(blob),secs=round(time.time()-t0,1)); print(json.dumps(st),flush=True); return st
if __name__=='__main__':
    names=sys.argv[1:] or list(NAME)
    json.dump([process(n) for n in names],open(f'{OUT}/stats.json','w'),indent=1)
