
/* Shared, progress-tracked fetch for the big binary models (src/data/*.bin.gz, built to hashed files listed in window.__JT_BIN).
   One request per file no matter who asks first (the preloader, the Experience scenery, the Projects castle); bytes are counted as they arrive so the UI can show real progress.
   __binFetch(url, low) -> Promise<ArrayBuffer> | __binFetch.release(url) frees the held copy once it is decoded | __binDl = {loaded,total,files:{name:{size,loaded,done}}} */
(function(){
var BIN=window.__JT_BIN||{},SZ=window.__JT_BINSZ||{},C={},P={loaded:0,total:0,files:{}},by={};
Object.keys(BIN).forEach(function(n){by[BIN[n]]=n;P.files[n]={url:BIN[n],size:SZ[n]||0,loaded:0,done:false,started:false};P.total+=SZ[n]||0});
window.__binDl=P;
function fin(f,n){if(!f)return;P.loaded+=n-f.loaded;f.loaded=n;f.done=true}
function B(url,low){
 if(C[url])return C[url];
 var f=P.files[by[url]];if(f)f.started=true;
 var p=fetch(url,low?{priority:'low'}:undefined).then(function(r){
  if(!r.ok)throw new Error('HTTP '+r.status);
  if(!r.body||!r.body.getReader)return r.arrayBuffer().then(function(ab){fin(f,ab.byteLength);return ab});
  var rd=r.body.getReader(),parts=[],n=0;
  return (function pump(){return rd.read().then(function(x){
   if(x.done){var out=new Uint8Array(n),o=0;parts.forEach(function(q){out.set(q,o);o+=q.length});fin(f,n);return out.buffer}
   parts.push(x.value);n+=x.value.length;if(f){P.loaded+=x.value.length;f.loaded+=x.value.length}return pump()})})()});
 p.catch(function(){delete C[url];if(f){P.loaded-=f.loaded;f.loaded=0;f.started=false}});
 C[url]=p;return p}
B.release=function(url){delete C[url]};
window.__binFetch=B;
})();
