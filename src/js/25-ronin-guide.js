
/* Ronin guide: the samurai on the Projects bridge.
   Once per page load, the first time the camera nears him, the camera stops, he speaks (recorded voice, only while the sound toggle is on) and a text bubble types along with it.
   If the visitor skips past him, scrolls back, or answers, he stays quiet from then on: they tap or click the samurai (or the "Tap the samurai" button) to hear him again. */
(function(){
var body=document.body,panel=document.getElementById('projects');
if(!panel)return;
var reduce=(window.__RM===true);
/* ---- the pages in the UI projects page: edit this list ---- */
var SITES=[
 {name:'Reble',kind:'Artist website concept',desc:'A dark, cinematic home for Meghalaya rapper Reble (Daiaphi Lamare): a two-persona hero, music, live dates, film credits, a concept store and bookings.',tags:['Concept site','Music','Store','Bookings'],url:'https://reble-demo-site.vercel.app/',ac:'#d11f3a',bg:'#2a0a10',glyph:'REBLE',img:['/shots/reble.jpg','https://reble-demo-site.vercel.app/assets/p7.jpg']},
 {name:'Raftaar',kind:'Artist website concept',desc:'Story timeline, music archive, live dates, store, the Kalamkaar label, a press kit and bookings, all in one place.',tags:['Concept site','Timeline','Music archive','Press kit'],url:'https://raftaar-demo-site.vercel.app/',ac:'#e0a84a',bg:'#1b1408',glyph:'RAFTAAR',img:['/shots/raftaar.jpg']}];
var CLIPS={first:{u:'/voice/ronin-first.mp3',g:1.1,t:'Traveler\u2026 you have walked a long road. The night is old, and the bridge remembers every step. Listen\u2026 and I will show you what waits beyond the gate.'},
 offer:{u:'/voice/ronin-offer.mp3',g:1,t:'Want to see more <b>cool UI projects</b> and templates?'},
 ret:{u:'/voice/ronin-return.mp3',g:.8,t:'You return\u2026 the <b>UI scrolls</b> are still sealed. Shall I open them?'},
 no:{u:'/voice/ronin-no.mp3',g:1.1,t:'Then go in peace\u2026 the gate awaits.'},
 yes:{u:'/voice/ronin-yes.mp3',g:1,t:'Follow the blade\u2026 the <b>scrolls</b> open.'}},
 YES='Show me',NO='Not now';
function ev(n,x){try{window.JT&&JT.track(n,x||{})}catch(e){}}
/* ---- voice: four short recordings, decoded once, played through a light room reverb ---- */
var AC=null,dry=null,wet=null,BUF={},LOADING=false,cur=null;
function audible(){return !!(window.JSND&&JSND.enabled&&JSND.enabled())}
function ac(){if(AC){if(AC.state==='suspended')try{AC.resume()}catch(e){}return AC}
 try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}
 var n=AC.sampleRate*1.8|0,ib=AC.createBuffer(2,n,AC.sampleRate);for(var c=0;c<2;c++){var d=ib.getChannelData(c),lp=0;for(var i=0;i<n;i++){lp+=((Math.random()*2-1)-lp)*.3;d[i]=lp*Math.pow(1-i/n,2.8)}}
 var rv=AC.createConvolver();rv.buffer=ib;wet=AC.createGain();wet.gain.value=.22;rv.connect(wet);wet.connect(AC.destination);
 dry=AC.createGain();dry.gain.value=1;dry.connect(AC.destination);dry.connect(rv);return AC}
function loadAll(){if(LOADING||!window.fetch)return;LOADING=true;var ctx=ac();if(!ctx)return;
 Object.keys(CLIPS).forEach(function(k){fetch(CLIPS[k].u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(ab){return new Promise(function(res,rej){ctx.decodeAudioData(ab,res,rej)})}).then(function(b){BUF[k]=b}).catch(function(){})})}
function dur(k){return BUF[k]?BUF[k].duration:0}
function speak(k){stopVoice();if(!audible()||!BUF[k]||!ac())return;var s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF[k];g.gain.value=CLIPS[k].g;s.connect(g);g.connect(dry);s.start(AC.currentTime+.05);cur={s:s,g:g}}
function stopVoice(){if(!cur)return;var c=cur;cur=null;try{c.g.gain.setTargetAtTime(0,AC.currentTime,.06);c.s.stop(AC.currentTime+.3)}catch(e){}}
/* ---- freezing the camera while he speaks ---- */
var locked=false;
function inRg(t){return !!(rg&&t&&rg.contains&&rg.contains(t))}
function blockW(e){if(inRg(e.target))return;e.preventDefault();e.stopPropagation()}
function blockK(e){if(e.key==='Escape'&&shown&&!done){e.preventDefault();decline();return}
 if(inRg(e.target))return;if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'].indexOf(e.key)>-1){e.preventDefault();e.stopPropagation()}}
function lock(){if(locked)return;locked=true;if(window.__rgFreeze)window.__rgFreeze();panel.classList.add('rg-lock');
 addEventListener('wheel',blockW,{passive:false,capture:true});addEventListener('touchmove',blockW,{passive:false,capture:true});addEventListener('keydown',blockK,true)}
function unlock(){if(!locked)return;locked=false;panel.classList.remove('rg-lock');
 removeEventListener('wheel',blockW,true);removeEventListener('touchmove',blockW,true);removeEventListener('keydown',blockK,true)}
/* ---- the bubble ---- */
var rg=null,tx,sr,row,typeT=null,shown=false,done=false,armed=true,autoDone=false,portrait='',timers=[],page=null,pageLast=null,lastK=0,lastDz=99,tapEl=null;
function later(fn,ms){var t=setTimeout(fn,ms);timers.push(t);return t}
function build(){if(rg)return;
 rg=document.createElement('div');rg.id='rg';rg.setAttribute('role','group');rg.setAttribute('aria-label','The ronin');
 rg.innerHTML='<div class="rg-dim"></div><div class="rg-fig" aria-hidden="true"><img alt="" decoding="async"></div><div class="rg-bub"><span class="rg-nm">The Ronin</span><div class="rg-tx" id="rgTx" aria-hidden="true"></div><span class="rg-sr" id="rgSr" role="status"></span><div class="rg-row" id="rgRow"><button type="button" class="rg-yes" id="rgYes">'+YES+'</button><button type="button" class="rg-no" id="rgNo">'+NO+'</button></div></div>';
 body.appendChild(rg);tx=rg.querySelector('#rgTx');sr=rg.querySelector('#rgSr');row=rg.querySelector('#rgRow');
 if(portrait)rg.querySelector('img').src='data:image/webp;base64,'+portrait;
 rg.querySelector('#rgYes').addEventListener('click',accept);rg.querySelector('#rgNo').addEventListener('click',decline)}
/* the text types over the length of the recording, so it lands as he finishes speaking */
function say(k,cb){clearInterval(typeT);tx.innerHTML='';var tmp=document.createElement('div');tmp.innerHTML=CLIPS[k].t;var plain=tmp.textContent,html=CLIPS[k].t;sr.textContent=plain;
 speak(k);
 if(reduce){tx.innerHTML=html;later(function(){if(cb)cb()},Math.min(dur(k)*1000,2500));return}
 var ms=dur(k)?Math.max(22,Math.min(120,dur(k)*1000*.9/plain.length)):34,i=0;tx.classList.add('type');
 typeT=setInterval(function(){i++;tx.textContent=plain.slice(0,i);if(i>=plain.length){clearInterval(typeT);tx.classList.remove('type');tx.innerHTML=html;if(cb)cb()}},ms)}
function showButtons(){row.classList.add('on');var b=rg.querySelector('#rgYes');if(b)try{b.focus({preventScroll:true})}catch(e){}}
function hide(){if(!rg||!shown)return;shown=false;timers.forEach(clearTimeout);timers=[];clearInterval(typeT);stopVoice();rg.classList.add('out');rg.classList.remove('in');unlock();
 setTimeout(function(){if(!shown)rg.classList.remove('on','out')},900)}
function show(how){if(shown||page&&page.classList.contains('on'))return;build();loadAll();shown=true;done=false;armed=false;autoDone=true;setTap(false);
 var k=how==='auto'?'first':'ret';ev('ronin_shown',{how:how});lock();
 row.classList.remove('on');tx.innerHTML='';rg.classList.remove('out');rg.classList.add('on');
 requestAnimationFrame(function(){requestAnimationFrame(function(){rg.classList.add('in')})});
 later(function(){say(k,function(){if(k==='first')later(function(){say('offer',function(){later(showButtons,250)})},700);else later(showButtons,250)})},900)}
function decline(){if(!shown||done)return;done=true;ev('ronin_decline');row.classList.remove('on');say('no',function(){later(hide,1100)})}
function accept(){if(!shown||done)return;done=true;ev('ronin_accept');row.classList.remove('on');say('yes',function(){later(function(){hide();openPage()},700)})}
/* ---- "Tap the samurai": the way back to him once the automatic greeting has happened ---- */
/* the visible cue is the floating mark above him in the 3D scene (15-projects-crossing.js reads hint()); this button only exists for keyboard and screen-reader users and appears when focused */
function setTap(on){if(!tapEl){tapEl=document.createElement('button');tapEl.type='button';tapEl.className='rg-tap';tapEl.setAttribute('aria-label','Speak with the samurai');tapEl.textContent='Speak with the samurai';tapEl.tabIndex=-1;tapEl.addEventListener('click',function(){show('tap')});body.appendChild(tapEl)}
 tapEl.tabIndex=on?0:-1;tapEl.setAttribute('aria-hidden',on?'false':'true')}
/* ---- the UI projects page ---- */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function buildPage(){if(page)return;page=document.createElement('div');page.id='rgp';page.setAttribute('role','dialog');page.setAttribute('aria-modal','true');page.setAttribute('aria-labelledby','rgpH');
 var cards=SITES.map(function(s,i){return '<article class="rgp-card"><div class="rgp-med" style="--ac:'+s.ac+';--bg:'+s.bg+'"><div class="poster" aria-hidden="true">'+esc(s.glyph)+'</div><img alt="Preview of the '+esc(s.name)+' website" data-i="'+i+'" hidden loading="lazy" decoding="async"></div>'+
  '<div class="rgp-b"><span class="rgp-k">'+esc(s.kind)+'</span><h3>'+esc(s.name)+'</h3><p class="rgp-d">'+esc(s.desc)+'</p><ul class="rgp-t">'+s.tags.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul><a class="rgp-go" href="'+esc(s.url)+'" target="_blank" rel="noopener" data-site="'+esc(s.name)+'">Visit site</a></div></article>'}).join('');
 page.innerHTML='<div class="rgp-in"><div class="rgp-top"><button type="button" class="rgp-back" id="rgpBack">Back to the bridge</button><span class="rgp-seal" aria-hidden="true">\u5DE7</span></div><h2 id="rgpH">UI projects</h2><p class="rgp-sub">Concept websites I designed and built for two rap artists. Open them live.</p><div class="rgp-grid">'+cards+'</div></div>';
 body.appendChild(page);
 page.querySelector('#rgpBack').addEventListener('click',closePage);
 page.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-site]');if(a)ev('ronin_visit',{site:a.getAttribute('data-site')})});
 page.addEventListener('keydown',function(e){if(e.key==='Escape'){e.stopPropagation();closePage()}});
 page.querySelectorAll('img[data-i]').forEach(function(im){var list=(SITES[+im.getAttribute('data-i')].img||[]).slice();
  function next(){var u=list.shift();if(!u){im.hidden=true;return}im.src=u}
  im.addEventListener('load',function(){im.hidden=false});im.addEventListener('error',next);next()})}
function openPage(){buildPage();pageLast=document.activeElement;page.scrollTop=0;page.classList.add('on');body.classList.add('rg-open');
 setTimeout(function(){var b=page.querySelector('#rgpBack');if(b)b.focus({preventScroll:true})},60)}
function closePage(){if(!page||!page.classList.contains('on'))return;page.classList.remove('on');body.classList.remove('rg-open');if(pageLast&&pageLast.focus)try{pageLast.focus({preventScroll:true})}catch(e){}}
/* ---- hooks ---- */
window.__rg={
 /* called every frame by the projects bridge: k = how near the camera is to him (0..1), dz = metres before him (positive = still approaching), skip = the visitor jumped with a button or arrow key */
 tick:function(k,dz,skip){lastK=k;lastDz=dz;
  if(dz<90)loadAll();
  if(dz>18)armed=true;
  if(!autoDone){
   if(!shown&&armed&&!skip&&dz<=7.5&&dz>0)show('auto');
   else if(!shown&&dz<-8)autoDone=true}
  setTap(autoDone&&!shown&&!(page&&page.classList.contains('on'))&&k>.2&&dz>-4)},
 canTap:function(){return autoDone&&!shown&&lastK>.15},
 hint:function(){return autoDone&&!shown&&!(page&&page.classList.contains('on'))&&lastK>.2&&lastDz>-4},
 tap:function(){show('tap')},
 locked:function(){return locked},
 open:function(){hide();openPage()}};
/* a quiet way back in: at the end of the projects list, and in the plain list when WebGL is off */
function more(){var l=panel.querySelector('.pb-list');if(!l||l.querySelector('.rg-more'))return;var b=document.createElement('button');b.type='button';b.className='rg-more';b.textContent='UI projects';b.addEventListener('click',function(){openPage()});l.appendChild(b)}
more();
/* leaving the Projects chapter closes everything */
new MutationObserver(function(){if(shown&&panel.hasAttribute('inert'))hide();if(panel.hasAttribute('inert')){closePage();setTap(false)}}).observe(panel,{attributes:true,attributeFilter:['inert']});
if(window.__jtData)window.__jtData('roninPortrait').then(function(b){portrait=(b||'').trim();if(rg&&portrait)rg.querySelector('img').src='data:image/webp;base64,'+portrait}).catch(function(){});
})();
