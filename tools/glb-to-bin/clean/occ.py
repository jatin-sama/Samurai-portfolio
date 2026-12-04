import pickle,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from world import dens
from scipy import ndimage as ndi
M=pickle.load(open('meshes.pkl','rb'))
SC=46.0; CS=0.2
def occ(key,floorm):
    H,p,t=M[key]; P=dens(p,t,.10/SC)*SC   # model-space origin bottom-centre, world scale, local frame
    out=dict(P=P)
    x0,z0=-14,-14; n=int(28/CS)
    fl=np.full((n,n),np.nan); top=np.full((n,n),-1e9)
    ix=((P[:,0]-x0)/CS).astype(int); iz=((P[:,2]-z0)/CS).astype(int)
    ok=(ix>=0)&(ix<n)&(iz>=0)&(iz<n)&(P[:,1]>floorm-1.2)&(P[:,1]<floorm+8)
    return P,ix,iz,ok,n,x0,z0
res={}
fig,ax=plt.subplots(1,3,figsize=(21,7))
for a,(k,fy) in zip(ax,[('exp-pillar-a',.737*SC),('exp-pillar-b',.698*SC),('exp-pillar-c',.761*SC)]):
    P,ix,iz,ok,n,x0,z0=occ(k,fy)
    # plateau = cells having points within +-0.12 of fy ; obstacle = points in (fy+0.12, fy+2.6)
    pl=np.zeros((n,n),bool); ob=np.zeros((n,n),bool); lowob=np.zeros((n,n),bool)
    m=ok&(np.abs(P[:,1]-fy)<0.12); pl[ix[m],iz[m]]=True
    m=ok&(P[:,1]>fy+0.12)&(P[:,1]<fy+2.6); ob[ix[m],iz[m]]=True
    pl=ndi.binary_closing(pl,iterations=2)
    res[k]=dict(pl=pl,ob=ob,x0=x0,z0=z0,cs=CS,fy=fy)
    img=np.zeros((n,n,3)); img[pl]=[.75,.9,.75]; img[ob]=[.9,.3,.3]; img[pl&ob]=[.9,.3,.3]
    a.imshow(img.transpose(1,0,2),origin='lower',extent=[x0,x0+n*CS,z0,z0+n*CS]); a.set_xlim(-8,8); a.set_ylim(-8,8); a.grid(True); a.set_title(k+' green=plateau red=obstacle (z up)')
plt.tight_layout(); plt.savefig('occ.png',dpi=60)
pickle.dump(res,open('occ.pkl','wb'))
