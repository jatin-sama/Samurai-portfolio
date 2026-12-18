
/* Preloader for the Projects castle and the Experience spires/bridge/castle (about 30 MB of models).
   Nothing here delays the first screen: it starts after the intro has finished, downloads one or two files at a time at low priority,
   in the order the visitor will need them (the section they are in goes first), and keeps the compressed bytes in memory so the scenes read them instantly.
   On desktop-class devices it also decodes each model while the page is idle, so the geometry and textures are ready before the walk starts.
   If a visitor still arrives early, a small chip shows the real download progress of what that section needs. */
(function(){
var BIN=window.__JT_BIN,B=window.__binFetch,P=window.__binDl,doc=document,body=doc.body;
if(!BIN||!B||!P||!Object.keys(BIN).length)return;
var cn=navigator.connection||{};
if(cn.saveData||/2g/.test(cn.effectiveType||'')||(navigator.deviceMemory&&navigator.deviceMemory<=2))return;
var SETS={projects:['castle'],experience:['exp-pillar-b','exp-bridge','exp-pillar-a','exp-pillar-c','exp-castle']};
var PANEL={projects:doc.getElementById('projects'),experience:doc.getElementById('experience')};
var ORDER=SETS.projects.concat(SETS.experience).filter(function(n){return BIN[n]&&P.files[n]});
var coarse=false;try{coarse=matchMedia('(pointer:coarse)').matches}catch(e){}
var dm=navigator.deviceMemory||0;
/* how many Experience models to decode ahead of time: all on desktop and well-equipped phones, the first three (the opening of the walk) on smaller ones */
var AHEAD=(!coarse||dm>=4)?99:3,WARM=!coarse||dm>=4;
var started=false,inflight=0,MAXF=(!cn.effectiveType||cn.effectiveType==='4g')?2:1,decoded={},dq=[],dbusy=false,fails={};
function active(){for(var k in PANEL){var el=PANEL[k];if(el&&!el.hasAttribute('inert')&&body.classList.contains('ui-in'))return k}return ''}
function next(){var a=active(),first=a?SETS[a]:[],i,n,list=first.concat(ORDER);
 for(i=0;i<list.length;i++){n=list[i];var f=P.files[n];if(f&&!f.started&&!f.done&&!fails[n])return n}return ''}
function pump(){while(inflight<MAXF){var n=next();if(!n)return;go(n)}}
function go(n){inflight++;B(BIN[n],true).then(function(){fails[n]=0;queueDecode(n)},function(){fails[n]=(fails[n]||0)+1;if(fails[n]<3)setTimeout(function(){P.files[n].started=false;pump()},4000);else fails[n]=9}).then(function(){inflight--;pump()})}
/* decode while idle: one model at a time, with a breather in between so scrolling stays smooth */
function queueDecode(n){var xi=SETS.experience.indexOf(n);if(decoded[n]||(xi>=AHEAD))return;decoded[n]=1;dq.push(n);runDecode()}
function runDecode(){if(dbusy||!dq.length)return;dbusy=true;var n=dq.shift();
 var idle=window.requestIdleCallback||function(f){return setTimeout(f,300)};
 idle(function(){var job;try{job=n==='castle'?(window.__castleLoad&&window.__castleLoad()):(window.__scenery&&window.__scenery.ok&&window.__scenery.ok()?window.__scenery.get(n):null)}catch(e){}
  Promise.resolve(job).catch(function(){}).then(function(){if(WARM&&n!=='castle')setTimeout(function(){if(window.__expWarm)window.__expWarm()},400);setTimeout(function(){dbusy=false;runDecode()},900)})},{timeout:4000})}
function start(){if(started)return;started=true;pump();doc.addEventListener('visibilitychange',pump)}
/* wait for the intro loader to leave, then a short pause, so the hero gets the whole connection first */
var w=setInterval(function(){if(doc.getElementById('ldr')||!body.classList.contains('ui-in'))return;clearInterval(w);setTimeout(start,1500)},300);
setTimeout(function(){if(!started&&!doc.getElementById('ldr')){clearInterval(w);start()}},20000);
/* ---- the progress chip ---- */
var chip=null,bar=null,txt=null;
function mk(){chip=doc.createElement('div');chip.id='preChip';chip.setAttribute('role','status');chip.setAttribute('aria-live','polite');chip.innerHTML='<span class="pc-t"></span><span class="pc-b"><i></i></span>';body.appendChild(chip);txt=chip.firstChild;bar=chip.querySelector('i')}
function prog(set){var l=0,t=0;SETS[set].forEach(function(n){var f=P.files[n];if(!f)return;t+=f.size||1;l+=f.done?(f.size||1):Math.min(f.loaded,f.size||f.loaded)});return t?l/t:1}
function ready(set){return SETS[set].every(function(n){var f=P.files[n];return !f||f.done})}
var shown='',pct=-1;
setInterval(function(){var a=active();
 if(!a||ready(a)){if(chip&&chip.classList.contains('on')){chip.classList.remove('on');shown=''}return}
 if(!chip)mk();var p=Math.round(prog(a)*100);
 if(shown!==a){shown=a;txt.textContent=(a==='projects'?'Preparing the bridge':'Preparing the path')}
 if(p!==pct){pct=p;bar.style.width=p+'%';txt.setAttribute('data-p',p+'%')}
 chip.classList.add('on')},350);
window.__pre={progress:prog,ready:ready,start:start};
})();
