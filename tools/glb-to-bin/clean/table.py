import clear,math,pickle,sys,itertools,time
from clear import *
from multiprocessing import Pool
_old=clear.score
clear.score=lambda mt:_old(mt)-4*max(0,mt['maxcurv']-.4)
ANGS=[-45,-30,-15,0,15,30,45]
KEYS={'A':'exp-pillar-a','B':'exp-pillar-b','C':'exp-pillar-c'}
PAR={'A':(.85,.7),'B':(.85,.7),'C':(.85,.7)}
def job(a):
    t,ai,ao=a; clr,md=PAR[t]
    di=None if ai is None else hv(ai); do=None if ao is None else hv(ao)
    try: m,out=clear.search(KEYS[t],di,do,CLR=clr,minD=md,maxcurv=.8,step=3,top=3)
    except Exception as e: return (a,[])
    return (a,[(r[0],r[1],r[2],r[3],r[4],r[5]) for r in out])
if __name__=='__main__':
    jobs=[]
    for t in 'ABC':
        for ai in ANGS:
            for ao in ANGS: jobs.append((t,ai,ao))
        for ao in ANGS: jobs.append((t,None,ao))
        for ai in ANGS: jobs.append((t,ai,None))
    t0=time.time()
    with Pool(8) as p: res=p.map(job,jobs,chunksize=1)
    pickle.dump(dict(res),open('table.pkl','wb')); print('done',len(jobs),round(time.time()-t0),'s')
    for t in 'ABC':
        print(t,'feasible mid pairs:',sum(1 for (a,r) in res if a[0]==t and a[1] is not None and a[2] is not None and r),'start:',[a[2] for a,r in res if a[0]==t and a[1] is None and r],'end:',[a[1] for a,r in res if a[0]==t and a[2] is None and r])
