import numpy as np, sys
sys.path.insert(0,'.')
import layout as Lm
from scipy.ndimage import minimum_filter
from convert import face_normals

def ring_dilate(idx,vis,nv,rings=2):
    vis=vis.copy()
    for _ in range(rings):
        vf=np.zeros(nv,bool); vf[idx[vis].ravel()]=True
        vis=vis|vf[idx].any(1)
    return vis

def visible_tris(p,idx,instances,Dmax,n_cams=40,cell_deg=0.25,margin=0.12,rings=2):
    fn,fc=face_normals(p,idx); nT=len(idx); vis=np.zeros(nT,bool)
    cams=Lm.cams(n_cams)
    AZ=np.radians(88); EL=np.radians(70); cell=np.radians(cell_deg)
    W=int(2*AZ/cell)+1; H=int(2*EL/cell)+1
    for pos,yaw,sc,pit in instances:
        R=Lm.Ry(yaw)@Lm.Rx(pit)
        xw=(fc*sc)@R.T+pos; nw=fn@R.T
        lo=xw.min(0); hi=xw.max(0)
        for cm,fw in cams:
            e=xw-cm; d=np.linalg.norm(e,axis=1); keep=d<Dmax
            if not keep.any(): continue
            fh=np.array([fw[0],0,fw[2]]); fh/=np.linalg.norm(fh); rt=np.array([-fh[2],0,fh[0]])
            z=e@fh; xr=e@rt; y=e[:,1]
            az=np.arctan2(xr,z); el=np.arctan2(y,np.hypot(xr,z))
            keep&=(np.abs(az)<AZ)&(np.abs(el)<EL)&(z>0)
            ids=np.nonzero(keep)[0]
            if len(ids)==0: continue
            ci=((az[ids]+AZ)/cell).astype(np.int64); cj=((el[ids]+EL)/cell).astype(np.int64)
            cid=cj*W+ci; zb=np.full(W*H,np.inf,np.float32); np.minimum.at(zb,cid,d[ids].astype(np.float32))
            zb2=zb.reshape(H,W); filled=minimum_filter(zb2,size=3); gap=~np.isfinite(zb2); zb2=np.where(gap,filled,zb2).ravel()
            dd=d[ids]; tol=0.35+0.008*dd
            facing=((-e[ids]*nw[ids]).sum(1)/np.maximum(dd,1e-9))>-margin
            vis[ids[(dd<=zb2[cid]+tol)&facing]]=True
    return ring_dilate(idx,vis,len(p),rings)
