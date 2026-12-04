import clear
from clear import *
_old=clear.score
def sc2(mt): return _old(mt)-4*max(0,mt['maxcurv']-.4)
clear.score=sc2
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
cfgs={'B_start':('exp-pillar-b',None,hv(35),.9,.75),'A_start':('exp-pillar-a',None,hv(35),1.0,.9),'C_mid':('exp-pillar-c',hv(35),hv(-35),.85,.7),'C_rev':('exp-pillar-c',hv(-35),hv(35),.85,.7),'C_end':('exp-pillar-c',hv(35),None,1.0,.9),'A_mid2':('exp-pillar-a',hv(35),hv(-35),.85,.7),'B_end':('exp-pillar-b',hv(35),None,.9,.75)}
sol={}
for name,(key,di,do,clr,md) in cfgs.items():
    m,out=clear.search(key,di,do,CLR=clr,minD=md,maxcurv=.8,step=2,top=8)
    sol[name]=(key,out); print(name,[(round(r[0],1),round(math.degrees(r[1])),round(r[5]['minD'],2),round(r[5]['len'],1),r[5]['T'],round(r[5]['maxcurv'],2)) for r in out[:5]])
pickle.dump({k:(v[0],[(r[0],r[1],r[2],r[3],r[4],r[5]) for r in v[1]]) for k,v in sol.items()},open('sol3.pkl','wb'))
fig,axs=plt.subplots(2,3,figsize=(21,14)); axs=axs.ravel()
sel=[('B_start',0),('A_mid2',0),('C_rev',0),('A_mid2',1),('C_rev',1),('B_end',0)]
for a,(nm,i) in zip(axs,sel):
    key,out=sol[nm]
    if i>=len(out): continue
    r=out[i]; m=Map(key); n=m.n; img=np.zeros((n,n,3)); img[m.pl]=[.8,.92,.8]; img[m.T]=[.95,.75,.3]; img[m.S]=[.9,.25,.25]
    a.imshow(img.transpose(1,0,2),origin='lower',extent=[X0,X0+n*CS,Z0,Z0+n*CS]); a.set_xlim(-12,13); a.set_ylim(-13,9); P=r[4]; a.plot(P[:,0],P[:,1],'b-',lw=2); a.plot(P[0,0],P[0,1],'ko'); a.plot(P[-1,0],P[-1,1],'ks'); a.set_title('%s #%d th=%d D=%.2f'%(nm,i,round(math.degrees(r[1])),r[5]['minD'])); a.grid(True)
plt.tight_layout(); plt.savefig('sol3.png',dpi=45)
