/* Scenery for the Experience ascent: three rock spires (pillar-a/b/c, each with shrines, lanterns, a torii and trees), a rope bridge and a castle on a cliff.
   Source: the supplied Tripo GLBs, converted by tools/glb-to-bin (see README "Experience scenery"). Every triangle the camera can see is kept 1:1 with the enhanced 2048px base + normal textures (tools/glb-to-bin/run_clean.py);
   only surfaces that no point of the walk can see (backs, undersides, occluded folds) were vertex-clustered down and their texture areas flattened.
   File layout (v3, gzip): [u32 hdrLen][json] then 6 sections [u32 len][data]: pos u16 x3, uv u16 x2 (delta + zigzag, one plane per byte), normal octahedral i8 x2 (same),
   index (high-water coding, 3 byte planes), base JPEG, normal JPEG.
   window.__scenery = { ok(), get(name)->Promise<asset|null>, mesh(name,opts)->Group|null, SH (shared uniforms), prefetch() }.
   mesh(): origin = bottom-centre of the model, 1 model unit = opts.scale world units. group.userData: mat, cw/rw (world centre/radius, call after positioning via .userData.measure()), set(opacity). */
(function(){
'use strict';
var T=window.THREE,jobs={},BIN=window.__JT_BIN||{};
var NAMES=['exp-pillar-a','exp-pillar-b','exp-pillar-c','exp-bridge','exp-castle'];
function ok(){
 if(!T)return false;
 var local=false;try{local=Object.keys(BIN).length>0}catch(e){}   /* models embedded in the page: no download to save, so the data-saver / low-memory opt-outs do not apply */
 if(!local){try{var cn=navigator.connection;if(cn&&(cn.saveData||/2g/.test(cn.effectiveType||'')))return false}catch(e){}
 if(navigator.deviceMemory&&navigator.deviceMemory<=2)return false}
 return typeof DecompressionStream!=='undefined'}
function src(n){return BIN[n]||('/data/'+n+'.bin.gz')}
function decode(buf){
 var dv=new DataView(buf),hl=dv.getUint32(0,true),o=4,H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,o,hl)));o+=hl;
 var sec=[],s,i,c,u8=new Uint8Array(buf),n=H.n,m=H.m;
 for(s=0;s<6;s++){var l=dv.getUint32(o,true);o+=4;sec.push([o,l]);o+=l+((4-l%4)%4)}
 var pos=new Float32Array(n*3),uv=new Float32Array(n*2),nor=new Float32Array(n*3),idx=new Uint32Array(m);
 var b=sec[0][0];
 for(c=0;c<3;c++){var lo=b+2*c*n,hi=lo+n,acc=0,mn=H.min[c],k=H.size[c]/65535,z;for(i=0;i<n;i++){z=u8[lo+i]|(u8[hi+i]<<8);acc=(acc+((z>>>1)^-(z&1)))&65535;pos[i*3+c]=mn+acc*k}}
 b=sec[1][0];
 for(c=0;c<2;c++){var lo2=b+2*c*n,hi2=lo2+n,acc2=0,z2;for(i=0;i<n;i++){z2=u8[lo2+i]|(u8[hi2+i]<<8);acc2=(acc2+((z2>>>1)^-(z2&1)))&65535;uv[i*2+c]=acc2/65535}}
 b=sec[2][0];
 var ox=new Float32Array(n),oy=new Float32Array(n);
 for(c=0;c<2;c++){var a3=0,z3,t=c?oy:ox,o3=b+c*n;for(i=0;i<n;i++){z3=u8[o3+i];a3=((a3+((z3>>>1)^-(z3&1))+128)&255)-128;t[i]=a3/127}}
 for(i=0;i<n;i++){var X=ox[i],Y=oy[i],Z=1-Math.abs(X)-Math.abs(Y);if(Z<0){var q=-Z;X+=X>=0?-q:q;Y+=Y>=0?-q:q}var L=Math.hypot(X,Y,Z)||1;nor[i*3]=X/L;nor[i*3+1]=Y/L;nor[i*3+2]=Z/L}
 b=sec[3][0];var hw=-1,v;
 for(i=0;i<m;i++){v=u8[b+i]|(u8[b+m+i]<<8)|(u8[b+2*m+i]<<16);if(v===0){hw++;idx[i]=hw}else idx[i]=hw+1-v}
 return{H:H,pos:pos,uv:uv,nor:nor,idx:idx,jb:new Uint8Array(buf,sec[4][0],sec[4][1]),jn:new Uint8Array(buf,sec[5][0],sec[5][1])}}
function img(bytes){return new Promise(function(res,rej){var im=new Image(),u=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));im.onload=function(){URL.revokeObjectURL(u);(im.decode?im.decode().catch(function(){}):Promise.resolve()).then(function(){res(im)})};im.onerror=function(){rej(new Error('jpg'))};im.src=u})}
function tex(im){var t=new T.Texture(im);t.flipY=false;t.encoding=T.LinearEncoding;t.anisotropy=16;t.needsUpdate=true;return t}
function get(name){
 if(jobs[name])return jobs[name];
 jobs[name]=(window.__binFetch?window.__binFetch(src(name)):fetch(src(name)).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.arrayBuffer()})).then(function(ab){
  if(window.__binFetch)window.__binFetch.release(src(name));var b=new Uint8Array(ab);
  if(b[0]===0x1f&&b[1]===0x8b)return new Response(new Blob([ab]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return ab}).then(function(ab){
  var D=decode(ab);return Promise.all([img(D.jb),img(D.jn)]).then(function(im){
   var g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(D.pos,3));g.setAttribute('normal',new T.BufferAttribute(D.nor,3));g.setAttribute('uv',new T.BufferAttribute(D.uv,2));g.setIndex(new T.BufferAttribute(D.idx,1));
   var H=D.H,c=new T.Vector3(H.min[0]+H.size[0]/2,H.min[1]+H.size[1]/2,H.min[2]+H.size[2]/2);
   g.boundingSphere=new T.Sphere(c,Math.hypot(H.size[0],H.size[1],H.size[2])/2);
   g.boundingBox=new T.Box3(new T.Vector3(H.min[0],H.min[1],H.min[2]),new T.Vector3(H.min[0]+H.size[0],H.min[1]+H.size[1],H.min[2]+H.size[2]));
   return{geo:g,map:tex(im[0]),nmap:tex(im[1]),H:H}})}).catch(function(e){try{console.warn('scenery',name,e&&e.message||e)}catch(x){}jobs[name]=null;return null});
 return jobs[name]}
/* uniforms shared by every scenery material (fog matches the Ascent's FogExp2 so the pieces sit in the same air) */
var SH={uCam:{value:new T.Vector3()},uTime:{value:0},uFogC:{value:new T.Color(0x1c080d)},uFogD:{value:.021},
 uMoonDir:{value:new T.Vector3(.1,.55,-.83).normalize()},uMoonC:{value:new T.Color(1,.36,.4)},uSky:{value:new T.Color(.52,.25,.34)},uGround:{value:new T.Color(.10,.04,.08)},uRimC:{value:new T.Color(1,.2,.28)}};
/* uShear: vertical shear y += z*uShear (model units) - lets a bridge climb without tilting its posts (normals follow the inverse transpose) */
var VS='varying vec2 vUv;varying vec3 vN;varying vec3 vP;varying vec3 vL;uniform float uShear;void main(){vUv=uv;vL=position;vec3 pp=position;pp.y+=pp.z*uShear;vec3 nn=normal;nn.z-=uShear*nn.y;vec4 w=modelMatrix*vec4(pp,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*nn);gl_Position=projectionMatrix*viewMatrix*w;}';
var FS='uniform sampler2D map;uniform sampler2D nmap;uniform vec3 uCam,uFogC,uMoonDir,uMoonC,uSky,uGround,uRimC,uMist,uTint;uniform float uOp,uFogD,uFogK,uRimK,uTime,uNorm,uGlow,uMistY0,uMistY1,uLampR,uFill;uniform vec2 uTs;uniform float uNCut;uniform vec4 uCutA[4];uniform vec4 uCutB[4];varying vec2 vUv;varying vec3 vN;varying vec3 vP;varying vec3 vL;'+
'float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1.,0.,0.)),f.x),mix(h3(i+vec3(0.,1.,0.)),h3(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h3(i+vec3(0.,0.,1.)),h3(i+vec3(1.,0.,1.)),f.x),mix(h3(i+vec3(0.,1.,1.)),h3(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}'+
'vec3 perturb(vec3 N,vec3 p,vec2 uv,vec3 m){vec3 q0=dFdx(p),q1=dFdy(p);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 S=normalize(q0*s1.t-q1*s0.t);vec3 Tt=normalize(-q0*s1.s+q1*s0.s);mat3 tsn=mat3(S,Tt,normalize(N));return normalize(tsn*m);}'+
'void main(){for(int i=0;i<4;i++){if(float(i)>=uNCut)break;vec2 d=vL.xz-uCutA[i].xy;float al=dot(d,uCutA[i].zw);float sd=dot(d,vec2(-uCutA[i].w,uCutA[i].z));if(abs(al)<uCutB[i].x&&abs(sd)<uCutB[i].y&&vL.y>uCutB[i].z&&vL.y<uCutB[i].w)discard;}vec2 ts=uTs;vec3 tx0=texture2D(map,vUv,-.3).rgb;vec3 tb=(texture2D(map,vUv+vec2(ts.x,0.),-.3).rgb+texture2D(map,vUv-vec2(ts.x,0.),-.3).rgb+texture2D(map,vUv+vec2(0.,ts.y),-.3).rgb+texture2D(map,vUv-vec2(0.,ts.y),-.3).rgb)*.25;vec3 tx=max(tx0+(tx0-tb)*.22,0.);vec3 N=normalize(vN);vec3 mn=texture2D(nmap,vUv).xyz*2.-1.;mn.xy*=uNorm;N=perturb(N,vP,vUv,normalize(mn));'+
'vec3 V=uCam-vP;float dist=length(V);V/=dist;'+
'float gn=vn(vP*2.3)*.5+vn(vP*7.1)*.3+vn(vP*21.)*.2;tx*=1.+(gn-.5)*.34*(1.-smoothstep(28.,90.,dist));'+
'vec3 amb=mix(uGround,uSky,N.y*.5+.5);float moon=max(dot(N,uMoonDir),0.);float fill=max(dot(N,V),0.)*uFill;'+
'float ld=dist;float lamp=max(dot(N,V),0.)*pow(max(1.-ld/uLampR,0.),2.);'+
'vec3 lit=tx*(amb+uMoonC*moon+uSky*fill+vec3(1.,.62,.34)*lamp*1.3);'+
'float fr=pow(1.-abs(dot(N,V)),2.4);lit+=uRimC*fr*uRimK;'+
'float rg=tx.g/(tx.r+.001);float warm=smoothstep(.55,.85,tx.r)*smoothstep(.2,.4,rg)*(1.-smoothstep(.62,.9,rg))*(1.-smoothstep(.28,.55,tx.b));'+
'lit+=tx*warm*uGlow*(.82+.18*sin(uTime*3.1+vP.x*.7+vP.z*.5));lit*=uTint;'+
'lit=mix(lit,uMist,(1.-smoothstep(uMistY0,uMistY1,vP.y))*.92);'+
'float f=1.-exp(-pow(uFogD*uFogK*dist,2.));lit=mix(lit,uFogC,f);gl_FragColor=vec4(lit,uOp);}';
/* mesh(name,{scale,shear,fogK,rimK,glow,tint,mist:[y0,y1] (world y of the mist fade at the base),fill,norm}) -> Promise<Group|null> */
function mesh(name,o){
 o=o||{};
 return get(name).then(function(A){
  if(!A)return null;
  var U={map:{value:A.map},nmap:{value:A.nmap},uCam:SH.uCam,uTime:SH.uTime,uFogC:SH.uFogC,uFogD:SH.uFogD,uMoonDir:SH.uMoonDir,uMoonC:SH.uMoonC,uSky:SH.uSky,uGround:SH.uGround,uRimC:SH.uRimC,
   uMist:{value:new T.Color(o.mistColor!=null?o.mistColor:0x24101a)},uTint:{value:new T.Color(o.tint!=null?o.tint:0xffffff)},uOp:{value:1},uFogK:{value:o.fogK!=null?o.fogK:1},uRimK:{value:o.rimK!=null?o.rimK:.5},
   uShear:{value:o.shear||0},uNorm:{value:o.norm!=null?o.norm:1},uGlow:{value:o.glow!=null?o.glow:.7},uMistY0:{value:o.mist?o.mist[0]:-1e4},uMistY1:{value:o.mist?o.mist[1]:-1e4+1},uLampR:{value:o.lampR||16},uFill:{value:o.fill!=null?o.fill:.45},uNCut:{value:0},uTs:{value:new T.Vector2(1/((A.map.image&&A.map.image.width)||1024),1/((A.map.image&&A.map.image.height)||1024))},uCutA:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4(),new T.Vector4()]},uCutB:{value:[new T.Vector4(),new T.Vector4(),new T.Vector4(),new T.Vector4()]}};
  /* o.cuts: gates opened through thin fences, rows [cx,cz,ux,uz,halfLen,halfWid,y0,y1] in model units (xz box rotated by u, kept above y0 so the floor stays) */
  if(o.cuts&&o.cuts.length){U.uNCut.value=Math.min(4,o.cuts.length);o.cuts.slice(0,4).forEach(function(c,i){U.uCutA.value[i].set(c[0],c[1],c[2],c[3]);U.uCutB.value[i].set(c[4],c[5],c[6],c[7])})}
  var mat=new T.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FS,transparent:false});mat.extensions={derivatives:true};
  var m=new T.Mesh(A.geo,mat),g=new T.Group();if(o.shear)m.frustumCulled=false;g.add(m);g.scale.setScalar(o.scale||1);
  g.userData.mat=mat;g.userData.name=name;
  g.userData.set=function(v){var tr=v<.999;if(mat.transparent!==tr){mat.transparent=tr;mat.depthWrite=true}U.uOp.value=v};
  g.userData.measure=function(){g.updateMatrixWorld(true);var s=A.geo.boundingSphere;g.userData.cw=s.center.clone().applyMatrix4(g.matrixWorld);g.userData.rw=s.radius*(o.scale||1)};
  return g})}
window.__scenery={ok:ok,get:get,mesh:mesh,SH:SH,names:NAMES,prefetch:function(){if(ok())NAMES.reduce(function(p,n){return p.then(function(){return get(n)})},Promise.resolve())}};
})();
