import pickle,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from world import dens
from scipy import ndimage as ndi
M=pickle.load(open('meshes.pkl','rb')); SC=46.; CS=.2; X0=Z0=-14.; N=int(28/CS)
FY={'exp-pillar-a':.737*SC,'exp-pillar-b':.698*SC,'exp-pillar-c':.761*SC}
res={}
fig,ax=plt.subplots(1,3,figsize=(24,8))
for a,k in zip(ax,FY):
    fy=FY[k]; H,p,t=M[k]; P=dens(p,t,.08/SC)*SC
    ix=((P[:,0]-X0)/CS).astype(int); iz=((P[:,2]-Z0)/CS).astype(int); ok=(ix>=0)&(ix<N)&(iz>=0)&(iz<N)
    hmax=np.full((N,N),-9.); hmin=np.full((N,N),9.)
    m=ok&(P[:,1]>fy+.12)&(P[:,1]<fy+2.6); np.maximum.at(hmax,(ix[m],iz[m]),P[m,1]-fy)
    pl=np.zeros((N,N),bool); m2=ok&(np.abs(P[:,1]-fy)<.12); pl[ix[m2],iz[m2]]=True
    pl=ndi.binary_fill_holes(ndi.binary_closing(pl,iterations=2)); lab,n=ndi.label(pl); sz=ndi.sum(pl,lab,range(1,n+1)); pl=lab==(1+int(np.argmax(sz)))
    ob=hmax>0; V=ndi.distance_transform_edt(pl)*CS
    res[k]=dict(pl=pl,hmax=hmax,V=V,fy=fy)
    img=np.zeros((N,N,3)); img[pl]=[.8,.92,.8]
    hm=np.where(ob,hmax,np.nan); im=a.imshow(np.ma.masked_invalid(hm.T),origin='lower',extent=[X0,X0+N*CS,Z0,Z0+N*CS],cmap='turbo',vmin=0,vmax=2.6,zorder=2)
    a.imshow(img.transpose(1,0,2),origin='lower',extent=[X0,X0+N*CS,Z0,Z0+N*CS],zorder=1); a.set_xlim(-9,9); a.set_ylim(-9,9); a.grid(True,zorder=5); a.set_title(k+' obstacle height above floor'); plt.colorbar(im,ax=a)
plt.tight_layout(); plt.savefig('occ2.png',dpi=55); pickle.dump(res,open('occ2.pkl','wb'))
