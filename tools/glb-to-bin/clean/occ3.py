import pickle,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from world import dens
from scipy import ndimage as ndi
M=pickle.load(open('meshes.pkl','rb')); SC=46.; CS=.2; X0=Z0=-14.; N=int(28/CS)
FY={'exp-pillar-a':.737*SC,'exp-pillar-b':.698*SC,'exp-pillar-c':.761*SC}
res=pickle.load(open('occ2.pkl','rb'))
fig,ax=plt.subplots(1,3,figsize=(24,8))
for a,k in zip(ax,FY):
    fy=FY[k]; H,p,t=M[k]; P=dens(p,t,.08/SC)*SC
    ix=((P[:,0]-X0)/CS).astype(int); iz=((P[:,2]-Z0)/CS).astype(int); ok=(ix>=0)&(ix<N)&(iz>=0)&(iz<N)
    ob=np.zeros((N,N),bool); m=ok&(P[:,1]>fy+.55)&(P[:,1]<fy+2.15); ob[ix[m],iz[m]]=True
    low=np.zeros((N,N),bool); m=ok&(P[:,1]>fy+.12)&(P[:,1]<=fy+.55); low[ix[m],iz[m]]=True
    ob=ndi.binary_closing(ob,iterations=1)  # close tiny gaps in rails
    res[k]['ob']=ob; res[k]['low']=low
    pl=res[k]['pl']; img=np.zeros((N,N,3)); img[pl]=[.8,.92,.8]; img[low&pl]=[.9,.85,.5]; img[ob]=[.9,.25,.25]
    a.imshow(img.transpose(1,0,2),origin='lower',extent=[X0,X0+N*CS,Z0,Z0+N*CS]); a.set_xlim(-9,9); a.set_ylim(-9,9); a.grid(True); a.set_title(k+' red=blocking(0.55-2.15m) yellow=low curb')
plt.tight_layout(); plt.savefig('occ3.png',dpi=55); pickle.dump(res,open('occ3.pkl','wb'))
