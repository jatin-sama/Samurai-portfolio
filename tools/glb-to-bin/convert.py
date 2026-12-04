"""GLB -> compact .bin.gz (same container idea as castle.bin.gz, v2).
Visible triangles are kept 1:1. Triangles that no camera in the allowed view cone can see (bottom / back) are vertex-cluster decimated.
Layout: [u32 hdrLen][json hdr] then 5 sections (u32 len + data, padded to 4): pos u16 (delta+zigzag byte planes), uv u16 (same), nor i8 (same), idx (delta zigzag byte planes), jpg base, jpg normal.
"""
import sys, json, struct, gzip, io, numpy as np
from PIL import Image
sys.path.insert(0,'.')
from glbio import load_glb

def face_normals(p,idx):
    a,b,c=p[idx[:,0]],p[idx[:,1]],p[idx[:,2]]
    n=np.cross(b-a,c-a); l=np.linalg.norm(n,axis=1,keepdims=True); l[l==0]=1; return n/l, (a+b+c)/3

def view_dirs(az_half, el_min, el_max, az_center=0.0, n_az=13, n_el=7):
    """unit vectors pointing FROM the object TO the camera. +z = model front; az measured from +z toward +x."""
    out=[]
    for az in np.linspace(-az_half,az_half,n_az):
        for el in np.linspace(el_min,el_max,n_el):
            a=np.radians(az+az_center); e=np.radians(el)
            out.append([np.sin(a)*np.cos(e), np.sin(e), np.cos(a)*np.cos(e)])
    return np.array(out)

def classify(p,idx,fn,fc,V,margin,ymin_hidden=None):
    # visible if some allowed view direction sees the face (n.e > -margin). Margin keeps silhouettes and curved surfaces safe.
    dots=fn@V.T
    vis=(dots.max(1)>-margin)
    return vis

def cluster_decimate(p,nor,uv,idx,vis,cell):
    """Merge vertices used ONLY by hidden triangles into grid clusters. Vertices touching any visible triangle stay untouched."""
    nv=len(p); used_vis=np.zeros(nv,bool); used_vis[idx[vis].ravel()]=True
    hid=idx[~vis]; hv=np.unique(hid.ravel()); hv=hv[~used_vis[hv]]
    remap=np.arange(nv,dtype=np.int64)
    if len(hv):
        mn=p.min(0); g=np.floor((p[hv]-mn)/cell).astype(np.int64)
        key=(g[:,0]*73856093)^(g[:,1]*19349663)^(g[:,2]*83492791)
        # exact grid key (avoid hash collisions)
        dim=(g.max(0)+1); key=(g[:,0]*dim[1]+g[:,1])*dim[2]+g[:,2]
        order=np.argsort(key,kind='stable'); ks=key[order]; first=np.r_[True,ks[1:]!=ks[:-1]]
        rep=hv[order][np.cumsum(first)-1]   # first member of each cluster is the representative
        remap[hv[order]]=rep
        # move representative to cluster centroid for a smoother silhouette
        cent=np.zeros((nv,3)); cnt=np.zeros(nv)
        np.add.at(cent,rep,p[hv[order]]); np.add.at(cnt,rep,1)
        r=np.unique(rep); p=p.copy(); p[r]=cent[r]/cnt[r][:,None]
    t=remap[idx]; keep=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])
    t=t[keep]; v2=vis[keep]
    # drop duplicate triangles among decimated ones
    if (~v2).any():
        s=np.sort(t[~v2],axis=1); _,u=np.unique(s,axis=0,return_index=True)
        k2=np.ones(len(t),bool); hid_idx=np.nonzero(~v2)[0]; k2[hid_idx]=False; k2[hid_idx[u]]=True; t=t[k2]
    return p,t

def morton3(q):
    def sp(x):
        x=x.astype(np.uint64)&0x1fffff
        x=(x|x<<32)&0x1f00000000ffff; x=(x|x<<16)&0x1f0000ff0000ff; x=(x|x<<8)&0x100f00f00f00f00f
        x=(x|x<<4)&0x10c30c30c30c30c3; x=(x|x<<2)&0x1249249249249249; return x
    return sp(q[:,0])|(sp(q[:,1])<<1)|(sp(q[:,2])<<2)

def reorder(p,nor,uv,t):
    """spatially coherent triangle order, then vertices renumbered by first use -> tiny index deltas, smooth position deltas"""
    q=((p-p.min(0))/(np.ptp(p,axis=0).max()+1e-9)*2097151)
    cen=q[t].mean(1); o=np.argsort(morton3(cen),kind='stable'); t=t[o]
    flat=t.ravel(); _,first=np.unique(flat,return_index=True); order=flat[np.sort(first)]
    new=np.empty(len(p),np.int64); new[order]=np.arange(len(order)); t=new[t]
    return p[order],nor[order],uv[order],t.astype(np.uint32)

def zz(a): a=a.astype(np.int64); return ((a<<1)^(a>>63)).astype(np.uint32)
def planes(z,bytes_=None):
    z=z.ravel().astype(np.uint32); nb=bytes_ or 4
    return b''.join(((z>>(8*i))&255).astype(np.uint8).tobytes() for i in range(nb))
def delta_u16(a):  # a: (n,k) uint16 -> zigzag delta along n, planes of 2 bytes, column-major per component
    d=np.diff(a.astype(np.int64),axis=0,prepend=np.zeros((1,a.shape[1]),np.int64))
    d=((d+32768)&0xFFFF)-32768            # wrap to int16 so the zigzag fits in 16 bits; the decoder wraps back with & 0xFFFF
    z=zz(d)&0xFFFF; return b''.join(planes(z[:,c],2) for c in range(a.shape[1]))
def delta_i8(a):
    d=np.diff(a.astype(np.int64),axis=0,prepend=np.zeros((1,a.shape[1]),np.int64)); d=((d+128)&255)-128; z=zz(d)&255
    return b''.join(z[:,c].astype(np.uint8).tobytes() for c in range(a.shape[1]))
def oct_enc(n):
    n=n/np.maximum(np.abs(n).sum(1,keepdims=True),1e-12); x,y,z=n[:,0],n[:,1],n[:,2]
    sx=np.where(x>=0,1.0,-1.0); sy=np.where(y>=0,1.0,-1.0)
    ox=np.where(z>=0,x,(1-np.abs(y))*sx); oy=np.where(z>=0,y,(1-np.abs(x))*sy)
    return np.clip(np.round(np.stack([ox,oy],1)*127),-127,127).astype(np.int8)
def hw_code(idx):
    idx=idx.astype(np.int64); hwm=np.maximum.accumulate(idx); prev=np.r_[-1,hwm[:-1]]
    return np.where(idx>prev,0,prev+1-idx).astype(np.uint32)
def pad(b): return b+b'\0'*((4-len(b)%4)%4)

def jpg(img,q): 
    bio=io.BytesIO(); img.save(bio,'JPEG',quality=q,optimize=True,progressive=True,subsampling=0); return bio.getvalue()

def encode(m,t,p,nor,uv,hdr_extra,base_img,normal_img,qbase=92,qnorm=88):
    mn=p.min(0); sz=p.max(0)-mn; sz[sz==0]=1
    P=np.round((p-mn)/sz*65535).astype(np.uint16)
    U=np.round(np.clip(uv%1.0 if False else uv,0,1)*65535).astype(np.uint16)
    N=oct_enc(nor/np.maximum(np.linalg.norm(nor,axis=1,keepdims=True),1e-9))
    idx=t.ravel().astype(np.int64); z=hw_code(idx)   # 0 = next new vertex (vertices are numbered by first use), else distance below the high-water mark
    secs=[delta_u16(P),delta_u16(U),delta_i8(N),planes(z,3),jpg(base_img,qbase),jpg(normal_img,qnorm)]
    H=dict(v=3,n=int(len(p)),m=int(len(idx)),min=[float(x) for x in mn],size=[float(x) for x in sz],ip=3,**hdr_extra)
    hb=json.dumps(H,separators=(',',':')).encode(); hb=hb+b' '*((4-len(hb)%4)%4)
    out=struct.pack('<I',len(hb))+hb
    for s in secs: out+=struct.pack('<I',len(s))+pad(s)
    return gzip.compress(out,9)
