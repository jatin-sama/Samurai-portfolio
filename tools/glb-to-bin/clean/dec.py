import gzip,struct,json,numpy as np
D='/home/claude/work/Samurai-portfolio-main/src/data/'
def decode(name):
    b=gzip.open(D+name+'.bin.gz').read(); u8=np.frombuffer(b,np.uint8)
    hl=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+hl]); o=4+hl; sec=[]
    for s in range(6):
        l=struct.unpack('<I',b[o:o+4])[0]; o+=4; sec.append((o,l)); o+=l+((4-l%4)%4)
    n=H['n']; m=H['m']; pos=np.zeros((n,3),np.float32); bo=sec[0][0]
    for c in range(3):
        lo=u8[bo+2*c*n:bo+2*c*n+n].astype(np.int64); hi=u8[bo+2*c*n+n:bo+2*c*n+2*n].astype(np.int64)
        z=lo|(hi<<8); d=(z>>1)^-(z&1); acc=np.cumsum(d)&65535
        pos[:,c]=H['min'][c]+acc*H['size'][c]/65535
    bo=sec[3][0]; v=u8[bo:bo+m].astype(np.int64)|(u8[bo+m:bo+2*m].astype(np.int64)<<8)|(u8[bo+2*m:bo+3*m].astype(np.int64)<<16)
    idx=np.zeros(m,np.int64); hw=-1
    # sequential high-water decode
    hwv=np.cumsum(v==0)-1
    idx=np.where(v==0,hwv,hwv+1-v)
    return H,pos,idx.reshape(-1,3)
if __name__=='__main__':
    import pickle
    out={}
    for n in ['exp-pillar-a','exp-pillar-b','exp-pillar-c','exp-bridge','exp-castle']:
        H,p,t=decode(n); out[n]=(H,p,t); print(n,p.shape,t.shape,p.min(0),p.max(0))
    pickle.dump(out,open('meshes.pkl','wb'))
