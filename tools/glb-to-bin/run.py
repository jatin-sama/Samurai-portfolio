import sys, glob, json, time, numpy as np
sys.path.insert(0,'.')
from glbio import load_glb
from convert import *
import vis2
import layout as Lm
from PIL import Image, ImageFilter
import cv2

OUT='./out'; import os; os.makedirs(OUT,exist_ok=True)
MARGIN=0.2

def instances_for(model):
    return Lm.instances(model)

def visibility(m,model):
    p=m['pos'].astype(np.float64); idx=m['idx']
    fn,fc=face_normals(p,idx)
    us=np.linspace(0.0,0.9,90)
    cams=np.array([Lm.P(u)+[0,1.7,0] for u in us]); fwd=np.array([Lm.TG(u) for u in us])
    cams=np.vstack([cams,cams+[0,1.0,0],cams+[0,-0.5,0]]); fwd=np.vstack([fwd,fwd,fwd])   # head bob / parallax
    Dmax=300 if model=='castle' else 95
    vis=np.zeros(len(idx),bool)
    for pos,yaw,sc in instances_for(model):
        c,s=np.cos(yaw),np.sin(yaw); R=np.array([[c,0,s],[0,1,0],[-s,0,c]])
        xw=(fc*sc)@R.T+pos; nw=fn@R.T
        for cm,fw in zip(cams,fwd):
            e=cm-xw; d=np.linalg.norm(e,axis=1); dd=np.maximum(d,1e-9)
            infront=((-e)*fw).sum(1)/dd>0.17        # inside a generous ~80 deg view cone (wide screens, mouse look)
            ok=infront&(d<Dmax)&((nw*e).sum(1)/dd>-MARGIN)
            vis|=ok
    return vis

def uv_mask(uv,idx_vis,size=1024,dil=3):
    mask=np.zeros((size,size),np.uint8)
    pts=(uv[idx_vis]*size)  # (n,3,2)
    pi=np.round(pts*16).astype(np.int32)
    for t in pi: cv2.fillConvexPoly(mask,t.reshape(3,1,2),255,shift=4)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*dil+1,2*dil+1)); return cv2.dilate(mask,k)

def flatten(img,mask,fill_default):
    a=np.asarray(img).astype(np.float32); m=(mask>0)[...,None]
    if m.sum()==0: return img
    # low-frequency fill: mean colour of used texels, lightly blurred neighbourhood mean
    mean=(a*m).sum((0,1))/m.sum() if fill_default is None else np.array(fill_default,np.float32)
    blur=cv2.GaussianBlur(a*m,(0,0),24); w=cv2.GaussianBlur(m.astype(np.float32),(0,0),24)[...,None]
    low=np.where(w>1e-3,blur/np.maximum(w,1e-3),mean) if fill_default is None else np.broadcast_to(mean,a.shape)
    out=np.where(m,a,low); return Image.fromarray(np.clip(out,0,255).astype(np.uint8))

def process(model,cell=0.008):
    f=glob.glob(f'./glb/*{Lm.MODELS[model]}*.glb')[0]
    m=load_glb(f); p,nor,uv,idx=m['pos'].astype(np.float64),m['nor'],m['uv'],m['idx']
    t0=time.time(); vis=vis2.visible_tris(p,idx.astype(np.int64),instances_for(model),300 if model=='castle' else 95,n_cams=40)
    nvis=int(vis.sum()); ntot=len(idx)
    p2,t2=cluster_decimate(p,nor,uv,idx.astype(np.int64),vis,cell)
    # drop unreferenced vertices, reorder for compression
    used=np.zeros(len(p2),bool); used[t2.ravel()]=True
    remap=-np.ones(len(p2),np.int64); remap[used]=np.arange(used.sum()); t3=remap[t2]
    p3,n3,u3=p2[used],nor[used],uv[used]
    mask=uv_mask(uv,idx[vis])
    base=flatten(m['tex']['base'],mask,None); normal=flatten(m['tex']['normal'],mask,(128,128,255))
    p4,n4,u4,t4=reorder(p3,n3,u3,t3)
    blob=encode(m,t4,p4,n4,u4,dict(model=model,tw=base.size[0],th=base.size[1]),base,normal)
    open(f'{OUT}/{model}.bin.gz','wb').write(blob)
    stats=dict(model=model,tris_in=int(ntot),tris_visible=nvis,tris_out=int(len(t4)),verts_in=int(len(p)),verts_out=int(len(p4)),bytes=len(blob),orig=os.path.getsize(f),secs=round(time.time()-t0,1))
    print(json.dumps(stats)); return stats,(p4,n4,u4,t4,base,normal,vis,m)

if __name__=='__main__':
    names=sys.argv[1:] or list(Lm.MODELS)
    allst=[]
    for nm in names: allst.append(process(nm)[0])
    json.dump(allst,open(f'{OUT}/stats.json','w'),indent=1)
