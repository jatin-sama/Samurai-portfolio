
/* Experience: "The Ascent" - a climb across rope bridges anchored on the summits of rock spires toward the blood moon and a castle.
   Driven by window.__expVal (0..1) from the walk-the-path controls; falls back to the scroll cards. */
(function(){
var body=document.body,panel=document.getElementById('experience'),cv=document.getElementById('x3');
if(!panel||!cv||!window.THREE)return;
if((window.__RM===true))return;
var T=window.THREE,S=null,running=false,failed=false,px=0,py=0,hudCh='';
var CAMMAX=.9;
function on(){return body.classList.contains('jv')&&!body.classList.contains('jdone')}
function cTex(w,h,fn){var c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return new T.CanvasTexture(c)}
function init(){
 var R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
 if(!R.getContext())throw new Error('no gl');
 R.setPixelRatio(Math.min(window.devicePixelRatio||1,2.2));R.setClearColor(0x06030a,1);
 var scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.1,420);scene.add(cam);
 scene.background=cTex(4,256,function(g,w,h){var r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'#04020a');r.addColorStop(.55,'#12060d');r.addColorStop(1,'#42101a');g.fillStyle=r;g.fillRect(0,0,w,h)});
 scene.fog=new T.FogExp2(0x1c080d,.021);
 scene.add(new T.AmbientLight(0x4a2230,.9));
 var lamp=new T.PointLight(0xff9a5a,1.5,17);lamp.position.set(.4,-.1,-1);cam.add(lamp);
 var glow=cTex(64,64,function(g){var r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
 /* path: five rope bridges, each one anchored on the summit of a rock spire at both ends; the camera crosses the summit between bridges (zig-zag climb). Data from tools/glb-to-bin/layout_clean.py (spire yaws + gate cuts solved against the real summit geometry) */
 var W={"path":[[0.0,0.0,10.0],[0.57,0.0,9.18],[1.15,0.0,8.36],[1.72,0.0,7.54],[2.29,0.0,6.72],[2.87,0.0,5.9],[3.44,0.0,5.09],[3.67,0.0,4.76],[4.36,0.35,3.77],[4.99,0.68,2.87],[5.62,0.84,1.97],[6.25,1.0,1.07],[6.88,1.23,0.17],[7.51,1.46,-0.73],[8.14,1.75,-1.63],[8.78,2.05,-2.53],[9.41,2.38,-3.43],[10.04,2.71,-4.34],[10.67,3.08,-5.24],[11.3,3.45,-6.14],[11.93,3.85,-7.04],[12.56,4.26,-7.94],[13.19,4.73,-8.84],[13.82,5.2,-9.74],[14.45,5.74,-10.64],[15.09,6.28,-11.54],[15.72,6.65,-12.44],[16.35,7.0,-13.35],[16.92,7.0,-14.16],[17.49,7.0,-14.98],[18.14,7.0,-15.75],[18.83,7.0,-16.47],[19.49,7.0,-17.23],[20.03,7.0,-18.06],[20.33,7.0,-19.01],[20.23,7.0,-20.0],[19.78,7.0,-20.88],[19.2,7.0,-21.7],[18.73,7.0,-22.38],[18.1,7.35,-23.28],[17.47,7.68,-24.18],[16.84,7.84,-25.09],[16.21,8.0,-25.99],[15.57,8.23,-26.89],[14.94,8.46,-27.79],[14.31,8.75,-28.69],[13.68,9.05,-29.59],[13.05,9.38,-30.49],[12.42,9.71,-31.39],[11.79,10.08,-32.29],[11.16,10.45,-33.2],[10.53,10.85,-34.1],[9.9,11.26,-35.0],[9.27,11.73,-35.9],[8.63,12.2,-36.8],[8.0,12.74,-37.7],[7.37,13.28,-38.6],[6.74,13.65,-39.5],[6.11,14.0,-40.4],[5.54,14.0,-41.22],[4.96,14.0,-42.04],[4.48,14.0,-42.91],[4.1,14.0,-43.84],[3.87,14.0,-44.81],[3.81,14.0,-45.81],[3.99,14.0,-46.79],[4.46,14.0,-47.67],[5.13,14.0,-48.4],[5.72,14.0,-49.22],[6.29,14.0,-50.04],[6.97,14.35,-51.01],[7.6,14.68,-51.91],[8.24,14.84,-52.81],[8.87,15.0,-53.72],[9.5,15.23,-54.62],[10.13,15.46,-55.52],[10.76,15.75,-56.42],[11.39,16.05,-57.32],[12.02,16.38,-58.22],[12.65,16.71,-59.12],[13.28,17.08,-60.02],[13.91,17.45,-60.92],[14.54,17.85,-61.83],[15.18,18.26,-62.73],[15.81,18.73,-63.63],[16.44,19.2,-64.53],[17.07,19.74,-65.43],[17.7,20.28,-66.33],[18.33,20.65,-67.23],[18.96,21.0,-68.13],[19.53,21.0,-68.95],[20.11,21.0,-69.77],[20.75,21.0,-70.53],[21.44,21.0,-71.26],[22.1,21.0,-72.01],[22.65,21.0,-72.85],[22.95,21.0,-73.8],[22.84,21.0,-74.78],[22.39,21.0,-75.67],[21.82,21.0,-76.49],[21.34,21.0,-77.17],[20.71,21.35,-78.07],[20.08,21.68,-78.97],[19.45,21.84,-79.87],[18.82,22.0,-80.77],[18.19,22.23,-81.67],[17.56,22.46,-82.58],[16.93,22.75,-83.48],[16.3,23.05,-84.38],[15.67,23.38,-85.28],[15.03,23.71,-86.18],[14.4,24.08,-87.08],[13.77,24.45,-87.98],[13.14,24.85,-88.88],[12.51,25.26,-89.78],[11.88,25.73,-90.69],[11.25,26.2,-91.59],[10.62,26.74,-92.49],[9.99,27.28,-93.39],[9.36,27.65,-94.29],[8.72,28.0,-95.19],[8.15,28.0,-96.01],[7.58,28.0,-96.83],[7.3,28.0,-97.78],[7.09,28.0,-98.76],[6.97,28.0,-99.75],[7.06,28.0,-100.75],[7.42,28.0,-101.67],[7.99,28.0,-102.49],[8.52,28.0,-103.25],[9.15,28.35,-104.15],[9.78,28.68,-105.05],[10.41,28.84,-105.95],[11.04,29.0,-106.85],[11.68,29.23,-107.75],[12.31,29.46,-108.65],[12.94,29.75,-109.55],[13.57,30.05,-110.45],[14.2,30.38,-111.36],[14.83,30.71,-112.26],[15.46,31.08,-113.16],[16.09,31.45,-114.06],[16.72,31.85,-114.96],[17.35,32.26,-115.86],[17.98,32.73,-116.76],[18.62,33.2,-117.66],[19.25,33.74,-118.56],[19.88,34.28,-119.47],[20.51,34.65,-120.37],[21.14,35.0,-121.27],[21.71,35.0,-122.09],[22.29,35.0,-122.91],[22.86,35.0,-123.72],[23.43,35.0,-124.54],[24.01,35.0,-125.36],[24.58,35.0,-126.18],[24.81,35.0,-126.51],[31.69,35.0,-136.34]],"segs":[[10.04,1.92,-4.34,-0.6109,0],[12.42,8.92,-31.39,0.6109,0],[12.65,15.92,-59.12,-0.6109,0],[15.03,22.92,-86.18,0.6109,0],[14.83,29.92,-112.26,-0.6109,0]],"pil":[["pillarB",3.31,-32.11,7.03,-3.0369,46.0],["pillarA",17.27,-26.9,-9.09,0.2793,46.0],["pillarC",0.81,-21.01,-41.3,1.0123,46.0],["pillarA",19.88,-12.9,-63.87,0.2793,46.0],["pillarC",7.34,-7.01,-96.9,2.2689,46.0],["pillarB",21.56,2.89,-123.63,0.1047,46.0],["pillarC",52.48,-37.72,29.2,-1.5469,48.0],["pillarB",-31.63,-28.4,6.81,1.5793,48.0],["pillarA",54.2,-19.52,-10.53,-1.6601,48.0],["pillarC",-21.42,-18.52,-104.28,0.2472,48.0],["pillarB",58.48,-10.08,-125.25,-0.3644,48.0],["pillarA",-34.4,-1.88,-150.04,0.3916,48.0]],"cas":[47.93,6.48,-159.52,-0.6109,62.0],"bs":22.0,"rise":7.0,"uEnd":0.9342,"land":[[1.86,0.0,7.34],[19.78,7.0,-17.63],[3.8,14.0,-45.56],[22.39,21.0,-72.42],[7.01,28.0,-99.25],[23.0,35.0,-123.93]],"abut":[[3.73,0.0,4.68,-0.6109,1],[16.35,7.0,-13.35,-0.6109,-1],[18.73,7.0,-22.38,0.6109,1],[6.11,14.0,-40.4,0.6109,-1],[6.34,14.0,-50.11,-0.6109,1],[18.96,21.0,-68.13,-0.6109,-1],[21.34,21.0,-77.17,0.6109,1],[8.72,28.0,-95.19,0.6109,-1],[8.52,28.0,-103.25,-0.6109,1],[21.14,35.0,-121.27,-0.6109,-1]],"lan":[[2.39,14.0,-50.56]],"cut":[[[0.00057,0.03281,-0.6561,0.7547,0.03804,0.02826,0.69909,0.75452]],[[0.11968,-0.239,-0.2928,-0.9562,0.0418,0.02826,0.73809,0.79352],[-0.02075,-0.07264,0.7771,-0.6293,0.04783,0.0413,0.68917,0.79352]],[[0.0508,0.093,0.3907,-0.9205,0.0337,0.02826,0.76209,0.81752],[0.20509,-0.00064,0.9986,0.0523,0.03098,0.02826,0.76209,0.81752]],[[0.11968,-0.239,-0.2928,-0.9562,0.0418,0.02826,0.73809,0.79352],[-0.02075,-0.07264,0.7771,-0.6293,0.04783,0.0413,0.68917,0.79352]],[[-0.03155,0.00066,0.9962,0.0872,0.0337,0.02826,0.76209,0.81752],[0.08333,0.08647,0.2588,0.9659,0.02011,0.02826,0.76209,0.81752]],[[-0.00014,0.03363,0.6561,-0.7547,0.03913,0.02826,0.69909,0.75452]]],"gates":[[3.13,0.0,5.54,2.5307,1.75,1.3],[19.53,7.0,-21.17,-2.5652,1.92,1.3],[5.68,14.0,-41.02,-2.5307,1.55,1.3],[5.79,14.0,-49.32,2.5307,1.43,1.3],[22.14,21.0,-75.96,-2.5652,1.92,1.3],[8.29,28.0,-95.81,-2.5307,1.55,1.3],[7.92,28.0,-102.39,2.5307,0.92,1.3],[21.71,35.0,-122.09,2.5307,1.8,1.3]],"mnt":[["pillarB",101.66,-46.87,53.11,-2.8727,86.0],["pillarA",-106.19,-39.0,-4.83,2.5945,95.0],["pillarC",122.13,-32.42,-152.91,-1.6389,104.0],["pillarB",-93.22,-23.53,-193.32,1.633,113.0]],"cp":[[11.78,3.76,-6.83],[16.35,7.0,-13.35],[10.67,10.76,-33.89],[8.34,12.45,-37.21],[14.4,17.76,-61.62],[18.96,21.0,-68.13],[13.29,24.76,-88.68],[8.15,28.0,-96.01],[16.58,31.76,-114.75],[18.91,33.45,-118.08]],"sg":[[18.34,6.44,-4.33],[23.79,10.6,-32.43],[15.77,13.58,-38.46],[2.76,17.6,-57.28],[19.18,19.89,-56.59],[26.4,24.6,-87.22],[18.39,27.58,-93.25],[4.12,31.6,-112.73],[20.1,33.25,-107.93],[25.41,36.36,-118.66]],"ws":[[28.8,8.5,-15.31],[-12.81,15.5,-37.7],[31.7,22.38,-60.18],[1.71,27.75,-84.29],[25.31,33.93,-111.53]],"tb":[[22.34,7.0,-18.24,-0.8859,0],[24.95,21.0,-73.02,-0.8863,0],[3.42,28.0,-101.57,0.7049,0]],"tbk":[1,5,7]};CAMMAX=W.uEnd||CAMMAX;
 var pts=W.path.map(function(v){return new T.Vector3(v[0],v[1],v[2])});
 var curve=new T.CatmullRomCurve3(pts,false,'catmullrom',.5),LEN=curve.getLength();
 function P(u){return curve.getPointAt(Math.max(0,Math.min(1,u)))}
 function TG(u){return curve.getTangentAt(Math.max(0,Math.min(1,u)))}
 var i,D=new T.Object3D(),glows=[],gates=[];
 if(!(window.__scenery&&window.__scenery.ok())){/* scenery files unavailable: a plain plank deck so the walk still works */
  var N=Math.round(LEN/.74),steps=new T.InstancedMesh(new T.BoxGeometry(5.4,.18,LEN/N),new T.MeshLambertMaterial({color:0x4a3434}),N);
  for(i=0;i<N;i++){var u=(i+.5)/N,p=P(u),tg=TG(u);D.position.set(p.x,p.y-.09,p.z);D.rotation.set(0,Math.atan2(tg.x,tg.z),0);D.updateMatrix();steps.setMatrixAt(i,D.matrix)}
  steps.frustumCulled=false;scene.add(steps)}
 /* stone: every bridge end is anchored in a dock cut into the spire summit (slab, stone collars round the posts, a rock facia hanging down the cliff); stone lanterns stand on the docks */
 /* procedural weathered stone for the dock slabs, collars, gate posts and landings (replaces flat grey colour) */
 function stoneGen(blocks){return function(g,w,h){var id=g.createImageData(w,h),d=id.data;function hs(x,y){var q=Math.sin(x*127.1+y*311.7)*43758.5453;return q-Math.floor(q)}
  function vn(x,y,f){x*=f;y*=f;var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;xf=xf*xf*(3-2*xf);yf=yf*yf*(3-2*yf);var x0=((xi%f)+f)%f,y0=((yi%f)+f)%f,x1=(x0+1)%f,y1=(y0+1)%f;return(hs(x0,y0)*(1-xf)+hs(x1,y0)*xf)*(1-yf)+(hs(x0,y1)*(1-xf)+hs(x1,y1)*xf)*yf}
  for(var y=0;y<h;y++)for(var x=0;x<w;x++){var u=x/w,v=y/h,f=.5*vn(u,v,4)+.28*vn(u,v,8)+.14*vn(u,v,16)+.08*vn(u,v,32),c=.5+.5*f,k=(y*w+x)*4;d[k]=c*214;d[k+1]=c*204;d[k+2]=c*208;d[k+3]=255}
  g.putImageData(id,0,0);g.lineCap='round';
  if(blocks)for(var r=0;r<3;r++){var by=r*h/3,off=(r%2)*w/6;for(var cI=-1;cI<4;cI++){var bx=off+cI*w/3;g.strokeStyle='rgba(20,14,18,.55)';g.lineWidth=3;g.strokeRect(bx+2,by+2,w/3-4,h/3-4)}}
  for(var i=0;i<14;i++){g.strokeStyle='rgba(18,12,16,.4)';g.lineWidth=1.4;g.beginPath();var sx=Math.random()*w,sy=Math.random()*h;g.moveTo(sx,sy);for(var q=0;q<4;q++){sx+=(Math.random()-.5)*60;sy+=(Math.random()-.2)*50;g.lineTo(sx,sy)}g.stroke()}
  for(i=0;i<90;i++){g.fillStyle='rgba(58,92,46,'+(.12+Math.random()*.25)+')';g.beginPath();g.arc(Math.random()*w,Math.random()*h,2+Math.random()*7,0,6.3);g.fill()}}}
 var stoneTex=cTex(512,512,stoneGen(true)),rockTex=cTex(512,512,stoneGen(false));
 stoneTex.wrapS=stoneTex.wrapT=T.RepeatWrapping;stoneTex.anisotropy=8;
 function bxg(w,h,d){var gm=new T.BoxGeometry(w,h,d),uv=gm.attributes.uv,T0=2.6,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(var f=0;f<6;f++)for(var q=0;q<4;q++){var i=f*4+q;uv.setXY(i,uv.getX(i)*dims[f][0]/T0,uv.getY(i)*dims[f][1]/T0)}return gm}
 var stoneM=new T.MeshLambertMaterial({map:stoneTex,color:0xc9c0cc}),mossM=new T.MeshLambertMaterial({map:stoneTex,color:0x58803f,emissive:0x050a04}),rockM=new T.MeshLambertMaterial({map:stoneTex,color:0x6a5b68}),lampM=new T.MeshBasicMaterial({color:0xffb45c,fog:false});
 function lantern(x,y,z){var g=new T.Group(),b=new T.Mesh(new T.BoxGeometry(.7,1.1,.7),stoneM);b.position.y=.55;g.add(b);var l=new T.Mesh(new T.BoxGeometry(.55,.55,.55),lampM);l.position.y=1.38;g.add(l);var c=new T.Mesh(new T.BoxGeometry(1.05,.22,1.05),stoneM);c.position.y=1.76;g.add(c);g.position.set(x,y,z);scene.add(g);
  var sp=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff8a40,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.6,fog:false}));sp.position.set(x,y+1.5,z);sp.scale.set(3.4,3.4,1);scene.add(sp);glows.push({sp:sp,ph:x*1.3+z})}
 function dock(a){/* a: [x,y,z,yaw,side] deck-end centre; local -z runs along the bridge (start to end); side +1 = bridge start (summit behind, +z), -1 = bridge end (summit ahead, -z) */
  var g=new T.Group(),sd=a[4],sl=new T.Mesh(bxg(6.6,1,4.6),stoneM);sl.position.set(0,-.53,1.3*sd);g.add(sl);
  var fc=new T.Mesh(bxg(5.9,7,4),rockM);fc.position.set(0,-4.53,1.2*sd);g.add(fc);
  var mo=new T.Mesh(bxg(6.0,.32,4.2),mossM);mo.position.set(0,-1.12,1.2*sd);g.add(mo);
  [-1,1].forEach(function(x){var c=new T.Mesh(bxg(1.5,.9,1.5),stoneM);c.position.set(x*1.63,.2,-.66*sd);g.add(c)});
  g.position.set(a[0],a[1],a[2]);g.rotation.y=a[3];scene.add(g)}
 function gatePost(x,y,z){var g=new T.Group(),b=new T.Mesh(bxg(.6,1.3,.6),stoneM);b.position.y=.65;g.add(b);var c=new T.Mesh(bxg(.82,.18,.82),stoneM);c.position.y=1.39;g.add(c);g.position.set(x,y,z);scene.add(g)}
 /* where the rim fence was opened for the walk, stone gate posts close the cut ends */
 (W.gates||[]).forEach(function(q){var ux=Math.sin(q[3]),uz=Math.cos(q[3]);[-1,1].forEach(function(sd){gatePost(q[0]-uz*sd*(q[5]+.15),q[1],q[2]+ux*sd*(q[5]+.15))})});
 W.abut.forEach(dock);W.lan.forEach(function(l){lantern(l[0],l[1]-.03,l[2])});
 if(!(window.__scenery&&window.__scenery.ok())){/* no spire files: round stone landings so the bridges still have somewhere to stand */
  var rockC=new T.MeshLambertMaterial({color:0x2a2530});
  W.land.forEach(function(c,k){var last=k===W.land.length-1,r=last?8:5.4,m1=new T.Mesh(new T.CylinderGeometry(r,r,.7,28),stoneM);m1.position.set(c[0],c[1]-.35,c[2]);scene.add(m1);
   var m2=new T.Mesh(new T.TorusGeometry(r-.1,.28,6,28),mossM);m2.rotation.x=Math.PI/2;m2.position.set(c[0],c[1]+.02,c[2]);scene.add(m2);
   var m3=new T.Mesh(new T.CylinderGeometry(r-.4,r*.55,70,18),rockC);m3.position.set(c[0],c[1]-.7-35,c[2]);scene.add(m3)})}
 /* sky: blood moon, stars, distant ridges */
 var endP=P(1),endT=TG(1);
 var moon=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:0}));
 moon.center.set(.5-.81/89.3,.5+3.43/59.5);
 window.__jtData('bloodMoonData').then(function(b64){new T.TextureLoader().load('data:image/jpeg;base64,'+b64.trim(),function(tx){tx.minFilter=T.LinearFilter;tx.generateMipmaps=false;moon.material.map=tx;moon.material.opacity=1;moon.material.needsUpdate=true})});
 moon.position.set(endP.x+endT.x*130,endP.y+56,endP.z+endT.z*130);moon.scale.set(193,129,1);scene.add(moon);
 var halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff2a32,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.42,fog:false}));
 halo.position.copy(moon.position);halo.scale.set(280,280,1);scene.add(halo);
 var sg=new T.BufferGeometry(),sa=new Float32Array(420*3);for(i=0;i<420;i++){var th=Math.random()*6.283,ph=Math.acos(Math.random()*.9+.05);sa[i*3]=Math.cos(th)*Math.sin(ph)*220;sa[i*3+1]=Math.cos(ph)*200;sa[i*3+2]=Math.sin(th)*Math.sin(ph)*220-60}
 sg.setAttribute('position',new T.BufferAttribute(sa,3));var stars=new T.Points(sg,new T.PointsMaterial({color:0xffe8dc,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:.8}));scene.add(stars);
 /* embers carried along with the camera */
 /* a few pale petals drifting down through the air (replaces the rising red embers) */
 var petTex=cTex(64,64,function(g,w,h){var gr=g.createRadialGradient(32,40,2,32,36,26);gr.addColorStop(0,'rgba(255,236,238,1)');gr.addColorStop(.6,'rgba(255,196,208,.95)');gr.addColorStop(1,'rgba(232,140,160,0)');g.fillStyle=gr;g.beginPath();g.moveTo(32,4);g.bezierCurveTo(54,18,52,50,32,60);g.bezierCurveTo(12,50,10,18,32,4);g.fill()});
 var pet=[];for(i=0;i<22;i++){var ps=new T.Sprite(new T.SpriteMaterial({map:petTex,transparent:true,depthWrite:false,fog:false,opacity:.85,rotation:Math.random()*6.28}));var pz=-3-Math.random()*24;ps.position.set((Math.random()-.5)*16,-4+Math.random()*11,pz);var psz=.28+Math.random()*.2;ps.scale.set(psz,psz*1.3,1);ps.userData={sp:.35+Math.random()*.5,sw:Math.random()*6.28,rot:(Math.random()-.5)*1.2};cam.add(ps);pet.push(ps)}
 /* mist banks drifting low between the spires */
 var mist=[];for(i=0;i<30;i++){var mu=Math.random(),mp=P(mu),ms=new T.Sprite(new T.SpriteMaterial({map:glow,color:0x3b1020,transparent:true,opacity:.2+Math.random()*.12,depthWrite:false,fog:false}));
  var sd=(Math.random()<.5?-1:1)*(10+Math.random()*50);ms.position.set(mp.x+sd,mp.y-10-Math.random()*16,mp.z+(Math.random()-.5)*20);var sz=50+Math.random()*60;ms.scale.set(sz,sz*.35,1);ms.userData.v=(Math.random()-.5)*.6;scene.add(ms);mist.push(ms)}
 /* shooting star across the sky ahead every so often */
 var shoot=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffe0d0,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false}));shoot.scale.set(16,1.1,1);cam.add(shoot);shoot.position.set(0,30,-120);shoot.userData={t:-1,next:3+Math.random()*4,dx:1,dy:-.35,x0:0,y0:30};
 /* ---- story layer: a plaque beside the path for every lantern (text read from the real chapter cards), hidden spirit lights to find, and pacing that dwells at each chapter ---- */
 var lis2=[].slice.call(document.querySelectorAll('#tl li')),nCh=Math.max(1,lis2.length),SERIF='"Cormorant Garamond","Hoefler Text",Georgia,serif',SANS='Jost,Arial,sans-serif';
 function shortTxt(t){t=(t||'').replace(/\s+/g,' ').trim();var m=t.match(/^(.{36,118}?)[,:;.](\s|$)/);return m?m[1]:(t.length>112?t.slice(0,110):t)}
 /* ---- inscription stones: a mossy boulder with a recessed carved panel (like a shrine kamiishi) on a stone pillar, pebbles stacked on and around it; the camera turns to it at each lantern ---- */
 var signs=[],TW=512,TH=700,TBL=W.tb||[];
 function rnd(seed){var a=seed*9301+49297;return function(){a=(a*9301+49297)%233280;return a/233280}}
 function n3(x,y,z,sd){var q=Math.sin(x*127.1+y*311.7+z*74.7+sd*19.19)*43758.5453;return q-Math.floor(q)}
 function vnoise(x,y,z,sd){var xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi;xf=xf*xf*(3-2*xf);yf=yf*yf*(3-2*yf);zf=zf*zf*(3-2*zf);function a(dx,dy,dz){return n3(xi+dx,yi+dy,zi+dz,sd)}
  return(a(0,0,0)*(1-xf)+a(1,0,0)*xf)*(1-yf)*(1-zf)+(a(0,1,0)*(1-xf)+a(1,1,0)*xf)*yf*(1-zf)+(a(0,0,1)*(1-xf)+a(1,0,1)*xf)*(1-yf)*zf+(a(0,1,1)*(1-xf)+a(1,1,1)*xf)*yf*zf}
 var LD=new T.Vector3(.35,.8,.5).normalize();
 function boulder(sd){var g=new T.SphereGeometry(1,60,44),pa=g.attributes.position,A=1.7,B=1.95,C=.95,zf=.4*C;
  for(var v=0;v<pa.count;v++){var x=pa.getX(v),y=pa.getY(v),z=pa.getZ(v),d=1+.16*(vnoise(x*1.6+3,y*1.6,z*1.6,sd)-.5)*2+.05*(vnoise(x*5,y*5,z*5,sd+7)-.5)*2;
   var X=x*A*d,Y=y*B*d,Z=z*C*d;if(Z>zf)Z=zf+(Z-zf)*.04;pa.setXYZ(v,X,Y+1.55,Z)}
  g.computeVertexNormals();var col=new Float32Array(pa.count*3),na=g.attributes.normal;
  for(v=0;v<pa.count;v++){var px=pa.getX(v),py=pa.getY(v),pz=pa.getZ(v),nx=na.getX(v),ny=na.getY(v),nz=na.getZ(v),nn=vnoise(px*1.4,py*1.4,pz*1.4,sd+3),fn=vnoise(px*6,py*6,pz*6,sd+11);
   var r=.46+.1*nn+.05*fn,gC=.44+.1*nn+.05*fn,b=.43+.09*nn+.05*fn;
   var mo=Math.min(1,Math.max(0,(ny*.9+(nn-.5)*1.3+(.35-(py-1.55)/B*.25)-.15)*1.4));mo*=(pz>zf-.05&&Math.abs(px)<1.25&&py>.5&&py<3.1)?.12:1;
   r+=(.24-r)*mo*.85;gC+=(.36-gC)*mo*.85;b+=(.15-b)*mo*.85;
   var li=vnoise(px*3.2+9,py*3.2,pz*3.2,sd+21);if(li>.7){var lk=Math.min(1,(li-.7)*5)*.6;r+=(.72-r)*lk;gC+=(.74-gC)*lk;b+=(.62-b)*lk}
   var sh=.46+.54*Math.max(0,nx*LD.x+ny*LD.y+nz*LD.z);col[v*3]=r*sh*1.12;col[v*3+1]=gC*sh*1.04;col[v*3+2]=b*sh*1.02}
  g.setAttribute('color',new T.BufferAttribute(col,3));return g}
 function pebbles(sd){var R=rnd(sd),parts=[],tpl=new T.IcosahedronGeometry(1,1),m4=new T.Matrix4(),q4=new T.Quaternion(),e4=new T.Euler(),vs=new T.Vector3(),sc=new T.Vector3();
  function put(x,y,z,s){e4.set(R()*3,R()*6,R()*3);q4.setFromEuler(e4);vs.set(x,y,z);sc.set(s*(1+R()*.5),s*(.5+R()*.3),s*(.8+R()*.4));m4.compose(vs,q4,sc);var g=tpl.clone();g.applyMatrix4(m4);g.computeVertexNormals();var pa=g.attributes.position,na=g.attributes.normal,c=new Float32Array(pa.count*3),tone=.34+R()*.3,wm=R();
   for(var v=0;v<pa.count;v++){var sh=.5+.5*Math.max(0,na.getX(v)*LD.x+na.getY(v)*LD.y+na.getZ(v)*LD.z);c[v*3]=tone*sh*(1+.3*wm);c[v*3+1]=tone*sh*(1+.08*wm);c[v*3+2]=tone*sh*(1-.1*wm)}
   g.setAttribute('color',new T.BufferAttribute(c,3));parts.push(g)}
  var top=[[0,0,0],[.3,0,.1],[-.3,0,.05],[.12,0,-.25],[-.14,0,.28],[.42,0,-.18],[-.45,0,-.12],[.1,.13,.02],[-.15,.12,.1],[.22,.12,-.1],[0,.25,0],[.06,.24,.12]];
  top.forEach(function(t){put(t[0]*1.05,3.48+t[1]+R()*.02,t[2]*1.05-.05,.16+R()*.07)});
  for(var k=0;k<34;k++){var a=(R()-.5)*2.6,rad=1.25+R()*.85;put(Math.sin(a)*rad,.1+R()*.08,Math.cos(a)*rad*.8+.35,.1+R()*.13)}
  for(k=0;k<9;k++){put(-1.5+R()*3,.1,-.9+R()*.4,.12+R()*.1)}
  var pos=[],nor=[],cl=[];parts.forEach(function(g){pos.push.apply(pos,g.attributes.position.array);nor.push.apply(nor,g.attributes.normal.array);cl.push.apply(cl,g.attributes.color.array)});
  var mg=new T.BufferGeometry();mg.setAttribute('position',new T.Float32BufferAttribute(pos,3));mg.setAttribute('normal',new T.Float32BufferAttribute(nor,3));mg.setAttribute('color',new T.Float32BufferAttribute(cl,3));return mg}
  function findLi(pred){for(var z=0;z<lis2.length;z++){if(pred(lis2[z]))return lis2[z]}return null}
 /* three tablets, one short tagline each (edit the words here); tapping one opens the brief details taken from the real chapter cards */
 var TAGS=[{org:'DigiStall',role:'Product Design Intern',tag:'Three platforms. One product experience.',stat:['3','platforms, one product experience'],find:function(){return findLi(function(l){return l.classList.contains('xp')})}},
  {org:'Poha Window Express',role:'Freelance Full-Stack Developer & Designer',tag:'Food ordering for 500+ customers a month.',stat:['500+','active customers every month'],find:function(){return findLi(function(l){return/^\s*Poha/i.test(l.textContent)})}},
  {org:'COSDVL',role:'Freelance Full-Stack Developer & Designer',tag:'A cosmetics journey, designed and shipped.',stat:['End to end','from design to final code'],find:function(){return findLi(function(l){return/^\s*COSDVL/i.test(l.textContent)})}}];
 function tagLines(c,cx){var out=[];out.push({t:c.org.toUpperCase(),f:'500 25px '+SANS,c:'#ff6a73',lh:40,gap:0,sp:5});
  cx.font='600 56px '+SERIF;var w=c.tag.split(/\s+/),line='',Ls=[];w.forEach(function(x){var t=line?line+' '+x:x;if(cx.measureText(t).width>TW-112&&line){Ls.push(line);line=x}else line=t});if(line)Ls.push(line);
  Ls.forEach(function(l,m){out.push({t:l,f:'600 56px '+SERIF,c:'#efe6d6',lh:64,gap:m===0?26:0})});
  out.push({t:'\u25c8  TAP THE STONE',f:'500 24px '+SANS,c:'#ffb25a',lh:40,gap:40,sp:5});return out}
 TBL.forEach(function(q,k){var TG=TAGS[k]||TAGS[0],cvs=document.createElement('canvas');cvs.width=TW;cvs.height=TH;var cx=cvs.getContext('2d'),lines=tagLines(TG,cx);
  /* recessed arch panel: darker cut stone, bevel, the text engraved (shadow below, light edge above) */
  function arch(c,inset){var x0=inset,x1=TW-inset,y0=inset,y1=TH-inset,r=(x1-x0)/2;c.beginPath();c.moveTo(x0,y1-26);c.lineTo(x0,y0+r);c.arc(TW/2,y0+r,r,Math.PI,0);c.lineTo(x1,y1-26);c.quadraticCurveTo(x1,y1,x1-26,y1);c.lineTo(x0+26,y1);c.quadraticCurveTo(x0,y1,x0,y1-26);c.closePath()}
  var base=document.createElement('canvas');base.width=TW;base.height=TH;var bx=base.getContext('2d');
  arch(bx,10);bx.fillStyle='rgba(10,6,9,.9)';bx.fill();bx.save();arch(bx,18);bx.clip();bx.drawImage(rockTex.image,0,0,TW,TH);var vg=bx.createLinearGradient(0,0,0,TH);vg.addColorStop(0,'rgba(8,4,8,.62)');vg.addColorStop(.5,'rgba(8,4,8,.40)');vg.addColorStop(1,'rgba(8,4,8,.66)');bx.fillStyle=vg;bx.fillRect(0,0,TW,TH);
  var tot=0;lines.forEach(function(l){tot+=l.gap+l.lh});var y=Math.max(136,Math.round(TH*.54-tot/2)),yy=[];lines.forEach(function(l){y+=l.gap;bx.font=l.f;try{bx.letterSpacing=(l.sp||0)+'px'}catch(e){}bx.textBaseline='alphabetic';
   bx.fillStyle='rgba(255,226,190,.24)';bx.fillText(l.t,60,y-1.5);bx.fillStyle='rgba(6,3,6,.92)';bx.fillText(l.t,60,y+1.6);bx.fillStyle='rgba(28,17,20,.85)';bx.fillText(l.t,60,y);yy.push(y);y+=l.lh;try{bx.letterSpacing='0px'}catch(e){}});
  bx.restore();arch(bx,10);bx.strokeStyle='rgba(255,230,200,.28)';bx.lineWidth=2;bx.stroke();arch(bx,16);bx.strokeStyle='rgba(0,0,0,.75)';bx.lineWidth=4;bx.stroke();
  var tex=new T.CanvasTexture(cvs);tex.anisotropy=8;
  function paint(n,pulse){cx.clearRect(0,0,TW,TH);cx.drawImage(base,0,0);cx.save();arch(cx,18);cx.clip();cx.globalCompositeOperation='lighter';
   lines.forEach(function(l,m){cx.font=l.f;try{cx.letterSpacing=(l.sp||0)+'px'}catch(e){}cx.textBaseline='alphabetic';
    if(m<n){cx.shadowColor='rgba(255,170,70,'+(.8*pulse)+')';cx.shadowBlur=14;cx.fillStyle='rgba(255,200,115,'+(.6+.4*pulse)+')'}else{cx.shadowBlur=0;cx.fillStyle='rgba(255,120,60,.18)'}cx.fillText(l.t,60,yy[m]);try{cx.letterSpacing='0px'}catch(e){}});
   cx.shadowBlur=0;cx.restore();tex.needsUpdate=true}
  paint(0,1);
  var Hp=q[4]||0,SCL=Hp>0?1:.9,stT=stoneTex.clone();stT.wrapS=stT.wrapT=T.RepeatWrapping;stT.repeat.set(2,Math.max(1,Hp/2.6));stT.needsUpdate=true;
  var bMat=new T.MeshBasicMaterial({vertexColors:true,fog:true}),pMat=new T.MeshBasicMaterial({vertexColors:true,fog:true}),stMat=new T.MeshBasicMaterial({map:stT,color:0x9a909a,fog:true}),front=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:0,fog:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  var grp=new T.Group();grp.position.set(q[0],q[1],q[2]);grp.rotation.y=q[3];grp.scale.setScalar(SCL);
  grp.add(new T.Mesh(boulder(k*13+5),bMat));var pm=new T.Mesh(pebbles(k*7+3),pMat);grp.add(pm);
  var panel=new T.Mesh(new T.PlaneGeometry(1.9,1.9*TH/TW),front);panel.position.set(0,1.55+.1,.95*.4+.03);grp.add(panel);
  if(Hp>.5){var cap=new T.Mesh(bxg(2.6,.34,2.2),stMat);cap.position.y=-.17;grp.add(cap);
  var pil=new T.Mesh(new T.CylinderGeometry(.82,1.02,Hp,4,1),stMat);pil.rotation.y=Math.PI/4;pil.position.y=-.34-Hp/2;grp.add(pil)}
  scene.add(grp);
  var cen=[q[0],q[1]+1.65*SCL,q[2]],gl2=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff9a4a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:0}));gl2.scale.set(6.5,8.5,1);gl2.position.set(cen[0]+Math.sin(q[3])*1.1,cen[1]+.1,cen[2]+Math.cos(q[3])*1.1);scene.add(gl2);
  var ringTex=cTex(128,128,function(g,w,h){g.strokeStyle='rgba(255,210,130,1)';g.lineWidth=5;g.shadowColor='rgba(255,170,70,1)';g.shadowBlur=10;g.beginPath();g.arc(64,64,48,0,6.3);g.stroke()}),fx=Math.sin(q[3])*1.2,fz=Math.cos(q[3])*1.2,rips=[0,1].map(function(){var r=new T.Sprite(new T.SpriteMaterial({map:ringTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:0}));r.position.set(cen[0]+fx,cen[1]+.1,cen[2]+fz);scene.add(r);return r});
  signs.push({grp:grp,front:front,gl:gl2,rips:rips,idx:k,k:(W.tbk||[1,5,9])[k],p:grp.position.clone(),cen:cen,paint:paint,n:0,N:lines.length,lit0:-1,pulse:1})});
 /* ---- the fox spirit: she wakes beside each stone when its inscription lights.
    A flat painting made to read as a body of light: three sheets at slightly different depths (blurred aura behind, the figure, a rim-light layer in front) so the walking camera shifts them against each other,
    the sheets are bent round a vertical axis, the hems sway in the vertex shader, she materialises from the feet up with a glowing dissolve edge, and blue spirit flames orbit her (hidden behind her body by the depth buffer). ---- */
 var spBest=0,SPA=540/849,SPH=3.5,SPU={t:{value:0},tex:{value:null}},spirits=[],spReady=false,spLimited=!!(window.__perf&&window.__perf.limited&&window.__perf.limited());
 var spVS='uniform float uT,uBend;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;float hh=uv.y,low=pow(1.-hh,1.6),x=(uv.x-.5)*2.;p.z-=x*x*uBend;p.x+=sin(uT*1.3+hh*5.+x*2.)*.075*low+sin(uT*.7+hh*2.)*.03+sin(uT*.6)*.04*hh;p.z+=sin(uT*1.1+hh*4.+x*3.)*.06*low;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}';
 var spFS='uniform sampler2D uMap;uniform float uT,uReveal,uOpacity,uMode,uSeed;uniform vec2 uTexel;uniform vec3 uTint;varying vec2 vUv;'+
  'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'+
  'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}'+
  'void main(){vec2 uv=vUv;float n=vn(uv*vec2(7.,10.)+uSeed+uT*.15)*.6+vn(uv*18.-uT*.2)*.4;'+
  'float th=uReveal*1.3-.14,d=n*.55+(1.-uv.y)*-.0+uv.y*.45;float vis=1.-smoothstep(th-.05,th,d),edge=smoothstep(th-.17,th,d)*vis;'+
  'if(uMode>.5&&uMode<1.5){vec2 u2=(uv-.5)*1.28+.5;float m=smoothstep(0.,.06,min(min(u2.x,1.-u2.x),min(u2.y,1.-u2.y)));vec4 b=texture2D(uMap,u2,4.5);float al=b.a*m*.7*(.78+.22*sin(uT*1.5+uSeed))*vis*uReveal*uOpacity;gl_FragColor=vec4(uTint*(.7+.6*b.a),al);return;}'+
  'uv.x+=sin(uT*1.6+uv.y*18.)*.0022*(1.-uv.y);vec4 c=texture2D(uMap,uv);float a=c.a;'+
  'float mn=min(min(texture2D(uMap,uv+vec2(uTexel.x*4.,0.)).a,texture2D(uMap,uv-vec2(uTexel.x*4.,0.)).a),min(texture2D(uMap,uv+vec2(0.,uTexel.y*4.)).a,texture2D(uMap,uv-vec2(0.,uTexel.y*4.)).a));float rim=clamp((a-mn)*2.2,0.,1.);float l=dot(c.rgb,vec3(.3,.59,.11));'+
  'if(uMode>1.5){float k=rim*1.25+smoothstep(.82,1.,l)*.28;gl_FragColor=vec4(mix(uTint,vec3(1.),.45),a*k*vis*uReveal*uOpacity*(.65+.35*sin(uT*2.1+uv.y*8.+uSeed)));return;}'+
  'float feet=mix(.12,1.,smoothstep(0.,.17+.09*n,uv.y));float fl=.9+.1*sin(uT*3.1+n*6.);'+
  'vec3 col=c.rgb*(.96+.1*sin(uT*1.2+uSeed))+uTint*(rim*.9+edge*1.5+pow(max(sin(uv.y*38.-uT*2.2+uv.x*6.),0.),8.)*.09);'+
  'float al=a*vis*feet*fl*uOpacity;if(al<.1)discard;gl_FragColor=vec4(col,min(1.,al*1.05));}';
 function spMat(mode,seed,add,side){var u={uMap:SPU.tex,uT:SPU.t,uBend:{value:.42},uReveal:{value:0},uOpacity:{value:0},uMode:{value:mode},uSeed:{value:seed},uTexel:{value:new T.Vector2(1/540,1/849)},uTint:{value:new T.Color(mode===0?0x9fc4ff:0x6f9dff)}};
  return new T.ShaderMaterial({uniforms:u,vertexShader:spVS,fragmentShader:spFS,transparent:true,depthWrite:mode===0,depthTest:true,side:T.DoubleSide,blending:add?T.AdditiveBlending:T.NormalBlending,fog:false})}
 var flameTex=cTex(128,192,function(g,w,h){var cx=64;g.translate(0,0);
  function tear(sc,col){g.beginPath();g.moveTo(cx,10+(1-sc)*60);g.bezierCurveTo(cx+10*sc,60,cx+46*sc,104,cx+34*sc,140);g.bezierCurveTo(cx+26*sc,172,cx-26*sc,172,cx-34*sc,140);g.bezierCurveTo(cx-46*sc,104,cx-10*sc,60,cx,10+(1-sc)*60);g.closePath();g.fillStyle=col;g.fill()}
  g.shadowColor='rgba(90,150,255,1)';g.shadowBlur=18;tear(1,'rgba(70,120,255,.55)');g.shadowBlur=10;tear(.78,'rgba(140,190,255,.8)');g.shadowBlur=0;tear(.5,'rgba(235,245,255,.95)');
  g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=5;g.beginPath();g.arc(cx,128,14,0.4,5.6);g.stroke()});
 var spGlowFloor=cTex(128,128,function(g){var r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(150,190,255,.95)');r.addColorStop(.4,'rgba(80,130,255,.4)');r.addColorStop(1,'rgba(40,80,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
 var spLight=new T.PointLight(0x6d9bff,0,13);scene.add(spLight);
 function buildSpirit(g,k){var q=TBL[g.idx]||TBL[0],W2=SPH*SPA,root=new T.Group(),body=new T.Group(),mats=[];
  function sheet(mode,sc,z,ro,add,seed){var m=spMat(mode,seed,add),geo=new T.PlaneGeometry(W2*sc,SPH*sc,22,34);geo.translate(0,SPH*sc/2-(sc-1)*SPH*.5*0,0);var mesh=new T.Mesh(geo,m);if(sc!==1)mesh.position.y=-(sc-1)*SPH*.5;mesh.position.z=z;mesh.renderOrder=ro;body.add(mesh);mats.push(m);return m}
  sheet(1,1.28,-.4,1,true,k*3.1);sheet(0,1,0,2,false,k*3.1);if(!spLimited)sheet(2,1,.24,3,true,k*3.1);
  root.add(body);
  var pool=new T.Mesh(new T.PlaneGeometry(4.2,4.2),new T.MeshBasicMaterial({map:spGlowFloor,color:0x6f9dff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:0}));pool.rotation.x=-Math.PI/2;pool.position.y=-.5;pool.renderOrder=0;root.add(pool);
  var fl=[],i;for(i=0;i<7;i++){var m=new T.SpriteMaterial({map:flameTex,color:0xbcd6ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:0}),s=new T.Sprite(m);s.renderOrder=5;root.add(s);fl.push({s:s,a:i/7*6.283+k,r:1.45+((i*37)%10)/10*.75,h:.5+((i*53)%10)/10*2.7,v:(.32+((i*29)%10)/10*.3)*(i%2?-1:1),z:.7+((i*13)%10)/10*.6,ph:i*1.7})}
  var N=34,pos=new Float32Array(N*3),pd=[];for(i=0;i<N;i++){pd.push({x:(Math.random()-.5)*2.6,y:Math.random()*3.8,z:(Math.random()-.5)*1.2,v:.25+Math.random()*.45,ph:Math.random()*6.28});}
  var pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));
  var pt=new T.Points(pg,new T.PointsMaterial({map:glow,color:0xa8c8ff,size:.16,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:0}));pt.frustumCulled=false;pt.renderOrder=5;root.add(pt);
  root.visible=false;scene.add(root);
  var sp={root:root,body:body,mats:mats,pool:pool,fl:fl,pt:pt,pd:pd,pos:pos,r:0,k:k,q:q,side:1};g.sp=sp;spirits.push(sp)}
 function placeSpirit(sp){var q=sp.q,a=S&&S.cam?S.cam.aspect:1.6,ox=(1.9+1.25*Math.max(0,Math.min(1,(a-.5)/.9)))*sp.side,oz=1.5,yw=q[3];
  sp.root.position.set(q[0]+ox*Math.cos(yw)+oz*Math.sin(yw),q[1]+.35,q[2]-ox*Math.sin(yw)+oz*Math.cos(yw));sp.bx=sp.root.position.x;sp.bz=sp.root.position.z;sp.by=sp.root.position.y}
 function spiritTick(g,lit,dt,t){var sp=g.sp;if(!sp)return;if(!spReady){sp.root.visible=false;return}
  var cp=S.cam.position,rp=sp.root.position,d=Math.hypot(cp.x-sp.bx,cp.z-sp.bz,(cp.y-sp.by)*.5),vis=1-Math.max(0,Math.min(1,(d-26)/22));
  sp.r+=((lit?1:0)-sp.r)*(1-Math.exp(-dt*1.25));
  if(sp.r<.01||vis<.01){sp.root.visible=false;return}
  sp.root.visible=true;placeSpirit(sp);
  var bob=Math.sin(t*1.1+sp.k*2)*.17;rp.y=sp.by+bob;sp.pool.position.y=-.3-bob;
  var yaw=Math.atan2(cp.x-rp.x,cp.z-rp.z);sp.body.rotation.y=yaw*.86+Math.sin(t*.5+sp.k)*.07+px*.28;sp.body.rotation.z=Math.sin(t*.7+sp.k)*.016-px*.025;sp.body.rotation.x=-py*.05;
  var rv=sp.r*sp.r*(3-2*sp.r),op=vis;
  sp.mats.forEach(function(m){m.uniforms.uReveal.value=rv;m.uniforms.uOpacity.value=op});
  sp.pool.material.opacity=rv*vis*(.34+.08*Math.sin(t*1.7+sp.k));
  var c=sp.body.position;
  sp.fl.forEach(function(f,i){var ang=f.a+t*f.v,fx=Math.sin(ang)*f.r,fz=Math.cos(ang)*f.z*1.1,fy=f.h+Math.sin(t*1.3+f.ph)*.22,flick=.85+.15*Math.sin(t*7+f.ph)+.08*Math.sin(t*13+f.ph*2),sc=(.56+.18*Math.sin(t*.9+f.ph))*flick;
   /* fx/fz are in her local frame (rotated to face the camera) */
   var cy=Math.cos(sp.body.rotation.y),sy=Math.sin(sp.body.rotation.y);f.s.position.set(fx*cy+fz*sy,fy,-fx*sy+fz*cy);f.s.scale.set(sc*.78,sc*1.12,1);f.s.material.opacity=Math.min(1,rv*1.2)*vis*(.72+.28*flick)*(i<5||!spLimited?1:0)});
  var P=sp.pos,pd=sp.pd,i;for(i=0;i<pd.length;i++){var e=pd[i];e.y+=dt*e.v;if(e.y>4){e.y=0;e.x=(Math.random()-.5)*2.6;e.z=(Math.random()-.5)*1.2}
   var cy2=Math.cos(sp.body.rotation.y),sy2=Math.sin(sp.body.rotation.y),ex=e.x+Math.sin(t*.8+e.ph)*.25;P[i*3]=ex*cy2+e.z*sy2;P[i*3+1]=e.y;P[i*3+2]=-ex*sy2+e.z*cy2}
  sp.pt.geometry.attributes.position.needsUpdate=true;sp.pt.material.opacity=rv*vis*.9;
  /* the blue light follows the strongest spirit */
  var li=rv*vis*2.4;if(li>spBest){spBest=li;spLight.position.set(rp.x,rp.y+1.8,rp.z)}}
 signs.forEach(function(g,k){buildSpirit(g,k)});
 (window.__jtData?window.__jtData('spiritTex'):Promise.resolve('')).then(function(b){if(!b)return;var img=new Image();img.onload=function(){var tx=new T.Texture(img);tx.anisotropy=8;tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter;tx.needsUpdate=true;SPU.tex.value=tx;spReady=true};img.src='data:image/webp;base64,'+b.trim()}).catch(function(){});
 /* mini page: tapping a glowing stone opens a short, themed summary (text read from the real chapter cards) */
 var mini=document.createElement('div');mini.id='xmini';mini.setAttribute('role','dialog');mini.setAttribute('aria-modal','true');mini.setAttribute('aria-labelledby','xm-t');
 mini.innerHTML='<div class="xm-bg"></div><div class="xm-scroll"><i class="xm-rod t"></i><div class="xm-paper"><button class="xm-x" type="button" aria-label="Close">\u2715</button><div class="xm-seal" aria-hidden="true">\u65c5</div><div class="xm-k"></div><h3 id="xm-t" class="xm-t"></h3><div class="xm-s"></div><div class="xm-orn" aria-hidden="true"><i></i></div><div class="xm-stat"><b></b><span></span></div><ol class="xm-b"></ol><button class="xm-go" type="button"><span>Back to the path</span></button></div><i class="xm-rod b"></i></div>';document.body.appendChild(mini);
 var miniLast=null;
 function mq(el,sel){var n=el&&el.querySelector(sel);return n?n.textContent.trim():''}
 function miniOpen(idx){var TG=TAGS[idx];if(!TG)return;var li=TG.find();if(!li)return;var head=li.classList.contains('xp'),par=head?li:(li.closest&&li.closest('li.xp')),items=[];
  var k=head?mq(li,'.org'):(mq(par,'.org')||'Independent'),t=head?mq(li,'.xtt'):TG.org,sub=(head?'':mq(par,'.xtt')+' \u00b7 ')+mq(par||li,'.dt');
  if(head){[].slice.call(li.querySelectorAll('li')).forEach(function(b){items.push(shortTxt(b.textContent))})}else items.push(li.textContent.replace(/\s+/g,' ').trim());
  mini.querySelector('.xm-k').textContent=k;mini.querySelector('.xm-t').textContent=t;mini.querySelector('.xm-s').textContent=sub.replace(/^\s*\u00b7\s*/,'');
  var st=TG.stat||['',''],stEl=mini.querySelector('.xm-stat');stEl.style.display=st[0]?'':'none';stEl.querySelector('b').textContent=st[0];stEl.querySelector('span').textContent=st[1];
  var ol=mini.querySelector('.xm-b'),NUM=['\u58f1','\u5f10','\u53c2','\u56db','\u4e94','\u516d','\u4e03'];ol.innerHTML='';ol.className='xm-b'+(items.length===1?' solo':'');
  items.forEach(function(x,ix){var e=document.createElement('li');if(items.length>1){var nm=document.createElement('i');nm.textContent=NUM[ix]||String(ix+1);nm.setAttribute('aria-hidden','true');e.appendChild(nm)}var sp=document.createElement('span');sp.textContent=x;e.appendChild(sp);ol.appendChild(e)});
  miniLast=document.activeElement;mini.classList.add('on');mini.querySelector('.xm-go').focus();if(navigator.vibrate)navigator.vibrate(18)}
 function miniClose(){if(!mini.classList.contains('on'))return;mini.classList.remove('on');if(miniLast&&miniLast.focus)try{miniLast.focus()}catch(e){}}
 mini.querySelector('.xm-bg').addEventListener('click',miniClose);mini.querySelector('.xm-x').addEventListener('click',miniClose);mini.querySelector('.xm-go').addEventListener('click',miniClose);
 document.addEventListener('keydown',function(e){if(e.key==='Escape')miniClose()});
 window.__miniClose=miniClose;
 function hitTablet(e){var r=cv.getBoundingClientRect(),best=null,bd=1e9;
  signs.forEach(function(g){if(!g.grp.visible||!S)return;if(S.cam.position.distanceTo(g.p)>48)return;var v=new T.Vector3(g.cen[0],g.cen[1],g.cen[2]).project(S.cam);if(v.z>1||v.z<-1)return;
   var up=new T.Vector3(g.cen[0],g.cen[1]+1.9,g.cen[2]).project(S.cam),cx2=(v.x*.5+.5)*r.width+r.left,cy2=(-v.y*.5+.5)*r.height+r.top,hh=Math.abs((up.y-v.y)*.5*r.height)*1.2,hw=hh*.66,dx=(e.clientX-cx2)/Math.max(hw,36),dy=(e.clientY-cy2)/Math.max(hh,54),dd=dx*dx+dy*dy;if(dd<1&&dd<bd){bd=dd;best=g}});return best}
 cv.addEventListener('click',function(e){if(!running||!S||mini.classList.contains('on'))return;var g=hitTablet(e);if(g)miniOpen(g.idx)});
 cv.addEventListener('pointermove',function(e){if(!running||!S||e.pointerType==='touch')return;cv.style.cursor=hitTablet(e)?'pointer':''});
 /* keyboard / screen-reader route to the same pages */
 TAGS.forEach(function(c,ix){var b=document.createElement('button');b.type='button';b.textContent='Open details: '+c.org;b.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);opacity:0';b.addEventListener('click',function(){miniOpen(ix)});panel.appendChild(b)});

 /* chapter pacing: lantern k lights at (k+1)/(n+1) of the drag - make the camera be at chapter k then, and ease to a near-stop there */
 var SAMP=[];for(i=0;i<=1400;i++)SAMP.push(curve.getPointAt(i/1400));
 function nearU(a){var bi=0,bd=1e9;for(var j=0;j<SAMP.length;j++){var d=Math.hypot(SAMP[j].x-a[0],SAMP[j].z-a[2])+Math.abs(SAMP[j].y-a[1])*.5;if(d<bd){bd=d;bi=j}}return bi/1400}
 var cpU=(W.cp||[]).map(nearU).sort(function(a,b){return a-b}),chU=[];
 for(i=0;i<nCh;i++){var f=cpU.length>1?i/Math.max(1,nCh-1)*(cpU.length-1):0,lo=Math.floor(f),hi=Math.min(cpU.length-1,lo+1);chU.push(cpU.length?cpU[lo]+(cpU[hi]-cpU[lo])*(f-lo):(i+1)/(nCh+1)*CAMMAX)}
 var bv=[0],bu=[0];for(i=0;i<nCh;i++){bv.push((i+1)/(nCh+1));bu.push(Math.min(chU[i],CAMMAX*.985))}bv.push(1);bu.push(CAMMAX);
 function mapU(v){v=Math.max(0,Math.min(1,v));for(var j=1;j<bv.length;j++){if(v<=bv[j]){var t=(v-bv[j-1])/(bv[j]-bv[j-1]||1),sm=t*t*(3-2*t),te=t+(sm-t)*.62;return bu[j-1]+(bu[j]-bu[j-1])*te}}return CAMMAX}
 /* spirit lights hidden off the path: tap them */
 var WL=['Every great product starts as a rough sketch.','Ship small. Learn fast. Ship again.','The best interface is the one nobody has to think about.','Behind every launch is a long night and a good lantern.','All five found. The road was never only about the summit.'],wsp=[];
 (W.ws||[]).forEach(function(q,j){var sp=new T.Sprite(new T.SpriteMaterial({map:glow,color:0x9ff5d8,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:0}));sp.scale.set(3.6,3.6,1);sp.position.set(q[0],q[1],q[2]);scene.add(sp);
  var core=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:0}));core.scale.set(1.1,1.1,1);core.position.copy(sp.position);scene.add(core);wsp.push({sp:sp,core:core,j:j,found:false,t:0,by:q[1]})});
 var chip=document.createElement('div');chip.style.cssText='position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 15.5vh);z-index:4;pointer-events:none;display:none;font:400 .72rem/1.4 Jost,Arial,sans-serif;letter-spacing:.26em;text-transform:uppercase;color:rgba(190,255,230,.92);text-shadow:0 0 14px rgba(120,255,210,.55);text-align:center;white-space:nowrap';
 chip.textContent='\u25c8 Spirit lights 0 / '+wsp.length+' \u2014 tap the glows off the path';/* the spirit-light counter is no longer shown */
 var toast=document.createElement('div');toast.style.cssText='position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 21vh);z-index:4;pointer-events:none;max-width:min(80vw,34rem);text-align:center;font:italic 500 clamp(1.1rem,2.4vw,1.6rem)/1.35 "Cormorant Garamond",Georgia,serif;color:#efe6d6;text-shadow:0 0 18px rgba(255,90,100,.6),0 2px 10px #000;opacity:0;transition:opacity .7s';panel.appendChild(toast);
 var found=0,toastT=0;
 function reveal(w){w.found=true;found++;chip.textContent=found>=wsp.length?'\u25c8 All spirit lights found':'\u25c8 Spirit lights '+found+' / '+wsp.length;toast.textContent=WL[Math.min(found-1,WL.length-1)];toast.style.opacity=1;toastT=5.2;if(navigator.vibrate)navigator.vibrate(found>=wsp.length?[30,40,60]:25);if(found>=wsp.length&&S)S.pulse=2.2}
 cv.addEventListener('click',function(e){if(!running||!S)return;var r=cv.getBoundingClientRect(),best=null,bd=1e9;
  wsp.forEach(function(w){if(w.found)return;var v=w.sp.position.clone().project(S.cam);if(v.z>1||v.z<-1)return;var px=(v.x*.5+.5)*r.width+r.left,py=(-v.y*.5+.5)*r.height+r.top,d=Math.hypot(px-e.clientX,py-e.clientY);if(d<bd){bd=d;best=w}});
  if(best&&bd<Math.max(52,r.width*.07))reveal(best)});
 var storyTick=function(dt,t,u){var cp2=S.cam.position,vv=window.__expVal||0;
  spBest=0;signs.forEach(function(g){var d=cp2.distanceTo(g.p),vis=1-Math.min(1,Math.max(0,(d-34)/40)),lit=vv>=(g.k+1)/(nCh+1)-.003;
   g.grp.visible=d<95;
   if(lit&&g.lit0<0)g.lit0=t;var want=lit?Math.min(g.N,Math.floor((t-g.lit0)/.55)+1):0;
   if(want!==g.n){g.n=want;g.paint(g.n,1)}
   var pl=.8+.2*Math.sin(t*2.4+g.k);if(lit&&Math.abs(pl-g.pulse)>.04){g.pulse=pl;g.paint(g.n,pl)}
   spiritTick(g,lit,dt,t);g.front.opacity=vis;g.gl.material.opacity=vis*(lit?.55:.14)*(.78+.22*Math.sin(t*2.6+g.k));
   g.rips.forEach(function(r,m){var ph=((t*.55+m*.5)%1),sc2=2.2+ph*5.2;r.scale.set(sc2,sc2,1);r.material.opacity=(lit&&vis>.05)?vis*(1-ph)*(1-ph)*.9:0})});
  spLight.intensity+=(spBest-spLight.intensity)*Math.min(1,dt*4);
  wsp.forEach(function(w){var d=cp2.distanceTo(w.sp.position);if(!w.found){var vis=1-Math.min(1,Math.max(0,(d-60)/50));w.sp.material.opacity=vis*(.55+.35*Math.sin(t*2.1+w.j*2));w.core.material.opacity=vis*.9;var y=w.by+Math.sin(t*.9+w.j)*.5;w.sp.position.y=y;w.core.position.y=y}
   else if(w.t<1.1){w.t+=dt;var k=w.t/1.1;w.sp.scale.setScalar(3.6+k*12);w.sp.material.opacity=(1-k)*.9;w.core.material.opacity=(1-k)}else{w.sp.material.opacity=0;w.core.material.opacity=0}});
  if(toastT>0){toastT-=dt;if(toastT<=0)toast.style.opacity=0}
  if(S.pulse>0){S.pulse-=dt;S.halo.material.opacity=.42+.5*Math.min(1,S.pulse);S.halo.scale.setScalar(280+50*Math.sin(S.pulse*3))}else if(S.halo.material.opacity>.43){S.halo.material.opacity=.42}};
 S={pr:Math.min(window.devicePixelRatio||1,2.2),fw:0,fx:0,fy:0,fz:0,focus:function(v){var bw=0,bk=-1;for(var k=0;k<signs.length;k++){var dv=Math.abs(v-(signs[k].k+1)/(nCh+1)),w=Math.max(0,1-dv/.045);w=w*w*(3-2*w);if(w>bw){bw=w;bk=k}}return bk<0?{w:0}:{w:bw,c:signs[bk].cen}},pet:pet,R:R,scene:scene,cam:cam,P:P,TG:TG,LEN:LEN,gates:gates,glows:glows,u:0,last:0,lamp:lamp,stars:stars,moon:moon,mist:mist,shoot:shoot,baseFov:62,roll:0,map:mapU,tick:storyTick,halo:halo,pulse:0,chip:chip,toast:toast};
 try{addScenery(W)}catch(e){try{console.warn('Ascent scenery',e)}catch(x){}}
 size();return S}
/* Scenery (04d + data/exp-*.bin.gz): the walk is a chain of five rope bridges, each anchored on the summit of a rock spire at both ends; more spires stand further out, the castle waits beyond the last one.
   W.segs rows: [x,y,z,yaw] of each bridge (sheared so the posts stay vertical), W.pil: [model,x,y,z,yaw,scale] (first six carry the walk, in walk order), W.cas: [x,y,z,yaw,scale].
   Purely additive: without the files the Ascent falls back to a plain plank deck on round stone landings. */
var NM={pillarA:'exp-pillar-a',pillarB:'exp-pillar-b',pillarC:'exp-pillar-c'},FAR=95;
function addScenery(W){
 var sc=window.__scenery;if(!sc||!sc.ok())return;
 var list=S.scn=[],chain=Promise.resolve();
 function put(g,x,y,z,yaw,pitch,far,keep){g.position.set(x,y,z);g.rotation.order='YXZ';g.rotation.set(pitch||0,yaw,0);S.scene.add(g);g.userData.measure();g.userData.set(0);g.userData.t0=-1;g.userData.far=!!far;g.userData.keep=!!keep;list.push(g)}
 function bridge(r){return sc.mesh('exp-bridge',{scale:W.bs,rimK:.5,glow:.9,shear:-W.rise/W.bs}).then(function(g){if(g)put(g,r[0],r[1],r[2],r[3],0,false,true)})}
 function spire(r,k){return sc.mesh(NM[r[0]],{scale:r[5],mist:[r[2],r[2]+r[5]*.24],rimK:.55,cuts:W.cut&&W.cut[k]}).then(function(g){if(g)put(g,r[1],r[2],r[3],r[4])})}
 W.pil.forEach(function(r,k){chain=chain.then(function(){return spire(r,k)});if(k<W.segs.length)chain=chain.then(function(){return bridge(W.segs[k])})});
 (W.mnt||[]).forEach(function(r){chain=chain.then(function(){return sc.mesh(NM[r[0]],{scale:r[5],fogK:.4,rimK:.75,mist:[r[2],r[2]+r[5]*.34]}).then(function(g){if(g)put(g,r[1],r[2],r[3],r[4],0,true)})})});/* giant mountains far off to the sides: scale and silhouette only, no path */
 chain.then(function(){var c=W.cas;return sc.mesh('exp-castle',{scale:c[4],fogK:.3,rimK:1.1,glow:1.1,mist:[c[1],c[1]+c[4]*.22]}).then(function(g){if(g)put(g,c[0],c[1],c[2],c[3],0,true)})}).catch(function(e){try{console.warn('Ascent scenery',e)}catch(x){}})}
function updScenery(now,t){
 var L=S.scn;if(!L||!L.length)return;
 var cp=S.cam.position,SH=window.__scenery.SH,near=[],i;SH.uCam.value.copy(cp);SH.uTime.value=t;SH.uFogC.value.setHex(0x1c080d);SH.uFogD.value=.021;
 for(i=0;i<L.length;i++){var g=L[i],U=g.userData,d=U.cw.distanceTo(cp)-U.rw;
  if(U.far)g.visible=true;else{g.visible=d<FAR;if(g.visible&&!U.keep)near.push([d,g])}
  if(g.visible){if(U.t0<0)U.t0=now;var f=Math.min(1,(now-U.t0)/1800);U.set(f*f*(3-2*f))}}
 var cap=(window.__perf&&window.__perf.limited&&window.__perf.limited())?3:5;
 if(near.length>cap){near.sort(function(a,b){return a[0]-b[0]});for(i=cap;i<near.length;i++)near[i][1].visible=false}}
function size(){if(!S)return;var w=panel.clientWidth||innerWidth,h=panel.clientHeight||innerHeight;S.R.setSize(w,h,false);S.cam.aspect=w/h;S.baseFov=w/h<.8?74:62;S.cam.fov=S.baseFov;S.cam.updateProjectionMatrix()}
function showUI(b){if(S&&S.chip){S.chip.style.display=b?'block':'none';if(!b)S.toast.style.opacity=0}}
function frame(now){
 if(!running)return;requestAnimationFrame(frame);
 if(!on()){running=false;showUI(false);return}
 var rawdt=(now-S.last)/1000,dt=Math.min(rawdt,.05);S.last=now;
 /* adaptive quality: if the device cannot hold roughly 28fps, step the render resolution down (never back up) so the walk stays smooth */
 if(rawdt<.25){S.ft=S.ft?S.ft*.93+rawdt*.07:rawdt;S.fc=(S.fc==null?-3:S.fc)+rawdt;if(S.fc>2.5){S.fc=0;if(S.ft>.036&&S.pr>1.01){S.pr=Math.max(1,S.pr-.25);S.R.setPixelRatio(S.pr);size()}}}
var tgt=S.map(window.__expVal||0),old=S.u;
 S.u+=(tgt-S.u)*(1-Math.exp(-dt*3));var u=S.u,t=now/1000;
 var p=S.P(u),q=S.P(u+.035),bob=Math.sin(t*2.2)*.025;
 S.cam.position.set(p.x,p.y+1.7+bob,p.z);var lx=q.x+px*3,ly=q.y+1.5+bob-py*1.2,lz=q.z,fo=S.focus(window.__expVal||0);
 if(fo.w>.04){S.fx+=(fo.c[0]-S.fx)*Math.min(1,dt*(S.fw<.05?40:5));S.fy+=(fo.c[1]-S.fy)*Math.min(1,dt*(S.fw<.05?40:5));S.fz+=(fo.c[2]-S.fz)*Math.min(1,dt*(S.fw<.05?40:5))}
 S.fw+=(fo.w-S.fw)*(1-Math.exp(-dt*4));if(S.fw>.003){var fk=Math.min(.94,S.fw*1.05);lx+=(S.fx-lx)*fk;ly+=(S.fy-ly)*fk;lz+=(S.fz-lz)*fk}
 S.cam.lookAt(lx,ly,lz);
 S.lamp.intensity=1.4+.25*Math.sin(t*9)+.12*Math.sin(t*23);
 S.glows.forEach(function(g){g.sp.material.opacity=.5+.12*Math.sin(t*4+g.ph)+.06*Math.sin(t*13+g.ph)});
 S.gates.forEach(function(e){var sp=e.g.userData.sp;if(sp){var d=u-e.u,k=Math.max(0,Math.min(1,1-Math.abs(d)/.12)),pass=d>-.03?1:0;sp.material.opacity=(.18+.62*k)*(.8+.2*Math.sin(t*3+e.u*40))*(pass||k>0?1:.25)}});
 /* polish: lanterns rise, mist drifts, shooting stars, the camera leans into turns and the view opens a little with speed */
 S.pet.forEach(function(q){var d=q.userData;q.position.y-=dt*d.sp;q.position.x+=Math.sin(t*.8+d.sw)*dt*.35;q.position.z+=(u-old)*S.LEN;q.material.rotation+=d.rot*dt;if(q.position.y<-5)q.position.y=6;if(q.position.z>2){q.position.z=-26}if(q.position.z<-28)q.position.z=1.5});

 S.mist.forEach(function(m){m.position.x+=m.userData.v*dt});
 var sh=S.shoot,sd2=sh.userData;sd2.next-=dt;if(sd2.t<0&&sd2.next<=0){sd2.t=0;sd2.x0=-50+Math.random()*60;sd2.y0=22+Math.random()*26;sd2.dx=Math.random()<.5?1:-1;sh.material.rotation=-sd2.dx*.32}
 if(sd2.t>=0){sd2.t+=dt;var k2=sd2.t/1.1;sh.position.set(sd2.x0+sd2.dx*k2*80,sd2.y0-k2*26,-120);sh.material.opacity=Math.sin(Math.min(1,k2)*Math.PI)*.9;if(k2>=1){sd2.t=-1;sd2.next=7+Math.random()*9;sh.material.opacity=0}}
 var t1=S.TG(u),t2=S.TG(Math.min(1,u+.012)),turn=t1.x*t2.z-t1.z*t2.x;S.roll+=(Math.max(-.05,Math.min(.05,turn*5))-S.roll)*.06;S.cam.rotateZ(S.roll);
 var spd=Math.abs((u-old)*S.LEN)/Math.max(dt,.001);S.cam.fov+=(S.baseFov+Math.min(6,spd*.35)-S.cam.fov)*.08;S.cam.updateProjectionMatrix();
 S.tick(dt,t,u);
 var dm=(u-old)*S.LEN;
 var alt=document.getElementById('xalt'),bar=document.getElementById('xbar'),ch=document.getElementById('xch');
 if(alt)alt.textContent=Math.round(S.P(u).y*10)/10+' m';if(bar)bar.style.width=Math.round((window.__expVal||0)*100)+'%';
 var cur=document.querySelector('#tl>li.xp.cur .org'),name=cur?cur.textContent:'Trailhead';if(ch&&name!==hudCh){hudCh=name;ch.textContent=name}
  updScenery(now,t);
 S.R.render(S.scene,S.cam)}
/* Called by 26-preload.js once a model has been downloaded and decoded: builds the scene while the visitor is elsewhere and uploads textures and shaders one at a time, so the walk starts with everything already on the GPU. */
var warmSeen=[];
function warmGpu(){if(!S||!S.scn||failed)return;var q=[];S.scn.forEach(function(g){g.traverse(function(o){var u=o.material&&o.material.uniforms;if(!u)return;['map','nmap'].forEach(function(k){var t=u[k]&&u[k].value;if(t&&warmSeen.indexOf(t)<0){warmSeen.push(t);q.push(t)}})})});
 if(!q.length)return;try{S.R.compile(S.scene,S.cam)}catch(e){}
 (function step(){var t=q.shift();if(!t)return;try{S.R.initTexture(t)}catch(e){}setTimeout(step,160)})()}
window.__expWarm=function(){if(failed)return;try{if(!S){if(!(window.__scenery&&window.__scenery.ok()))return;init()}}catch(e){S=null;return}setTimeout(warmGpu,250)};
function activate(){
 if(failed||!on())return;
 try{if(!S)init();body.classList.add('x3d');size();if(!running){running=true;S.last=performance.now();requestAnimationFrame(frame)}window.__cov11=true;showUI(true)}
 catch(e){failed=true;window.__cov11=false;body.classList.remove('x3d');running=false;try{console.error('Ascent unavailable, using scroll cards',e)}catch(x){}}}
document.addEventListener('portfolio:view',function(e){if(e.detail&&e.detail.id==='experience'){if(S)S.u=S.map(window.__expVal||0);setTimeout(activate,0)}else{running=false;window.__cov11=false;showUI(false);if(window.__miniClose)window.__miniClose()}});
if(location.hash==='#experience')setTimeout(activate,60);
addEventListener('resize',size);
panel.addEventListener('pointermove',function(e){px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5});
var ty=null;panel.addEventListener('touchstart',function(e){ty=e.target.closest&&e.target.closest('#tl')?null:e.touches[0].clientY},{passive:true});
panel.addEventListener('touchmove',function(e){if(ty==null||!running)return;var y=e.touches[0].clientY,dy=ty-y;ty=y;if(window.__expSet)window.__expSet((window.__expVal||0)+dy/650)},{passive:true});
document.addEventListener('visibilitychange',function(){if(document.hidden)running=false;else if(on()&&S&&!failed)activate()});
})();
