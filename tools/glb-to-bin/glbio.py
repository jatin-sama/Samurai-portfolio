import struct, json, io, numpy as np
from PIL import Image
def load_glb(path):
    d=open(path,'rb').read()
    jl=struct.unpack('<I',d[12:16])[0]
    j=json.loads(d[20:20+jl]); o=20+jl+8
    binb=d[o:o+struct.unpack('<I',d[20+jl:24+jl])[0]]
    def acc(i):
        a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]
        ct={5126:np.float32,5123:np.uint16,5125:np.uint32}[a['componentType']]
        n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
        off=bv.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(binb,dtype=ct,count=a['count']*n,offset=off).reshape(-1,n) if n>1 else np.frombuffer(binb,dtype=ct,count=a['count'],offset=off)
    p=j['meshes'][0]['primitives'][0]
    pos=acc(p['attributes']['POSITION']).astype(np.float32); nor=acc(p['attributes']['NORMAL']).astype(np.float32)
    uv=acc(p['attributes']['TEXCOORD_0']).astype(np.float32); idx=acc(p['indices']).astype(np.uint32).reshape(-1,3)
    imgs=[]
    for im in j['images']:
        bv=j['bufferViews'][im['bufferView']]; imgs.append(Image.open(io.BytesIO(binb[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])).convert('RGB'))
    mat=j['materials'][0]; pb=mat['pbrMetallicRoughness']
    tex={'normal':imgs[j['textures'][mat['normalTexture']['index']]['source']],'base':imgs[j['textures'][pb['baseColorTexture']['index']]['source']],'mr':imgs[j['textures'][pb['metallicRoughnessTexture']['index']]['source']]}
    node=j['nodes'][0]; pos=pos+np.array(node.get('translation',[0,0,0]),dtype=np.float32)
    return dict(pos=pos,nor=nor,uv=uv,idx=idx,tex=tex)
