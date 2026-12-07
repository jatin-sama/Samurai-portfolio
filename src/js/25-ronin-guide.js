
/* Ronin guide: the samurai who waits on the Projects bridge. When the camera nears him (15-projects-crossing.js turns it slightly toward him and calls __rg.tick),
   a bubble opens like the kitsune guide and offers the UI projects page. Voice: a synthesised ghost murmur, only while the sound toggle is on. */
(function(){
var body=document.body,panel=document.getElementById('projects');
if(!panel)return;
var reduce=(window.__RM===true),KEY='jamtin_rg_seen';
/* ---- the pages in the UI projects page: edit this list ---- */
var SITES=[
 {name:'Reble',kind:'Artist website concept',desc:'A dark, cinematic home for Meghalaya rapper Reble (Daiaphi Lamare): a two-persona hero, music, live dates, film credits, a concept store and bookings.',tags:['Concept site','Music','Store','Bookings'],url:'https://reble-demo-site.vercel.app/',ac:'#d11f3a',bg:'#2a0a10',glyph:'REBLE',img:['/shots/reble.jpg','https://reble-demo-site.vercel.app/assets/p7.jpg']},
 {name:'Raftaar',kind:'Artist website concept',desc:'Story timeline, music archive, live dates, store, the Kalamkaar label, a press kit and bookings, all in one place.',tags:['Concept site','Timeline','Music archive','Press kit'],url:'https://raftaar-demo-site.vercel.app/',ac:'#e0a84a',bg:'#1b1408',glyph:'RAFTAAR',img:['/shots/raftaar.jpg']}];
var LINES={first:['Traveler\u2026 you crossed the whole bridge. Want to see more <b>cool UI projects</b> and templates?'],back:['You return\u2026 the <b>UI scrolls</b> are still sealed. Shall I open them?']},
 YES='Show me',NO='Not now';
function seen(){try{return +localStorage.getItem(KEY)||0}catch(e){return 0}}
function mark(){try{localStorage.setItem(KEY,String(seen()+1))}catch(e){}}
function ev(n,x){try{window.JT&&JT.track(n,x||{})}catch(e){}}
/* ---- ghost voice (Web Audio, no files): a low sawtooth through vowel formants in a long hall, a bell, a drone ---- */
var AC=null,bus=null,amb=null,lastV=0,NB=null;
function audible(){return !!(window.JSND&&JSND.enabled&&JSND.enabled())}
function ac(){if(AC){if(AC.state==='suspended')try{AC.resume()}catch(e){}return AC}
 try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}
 var out=AC.createGain();out.gain.value=.9;var cp=AC.createDynamicsCompressor();out.connect(cp);cp.connect(AC.destination);
 var n=AC.sampleRate*3.2|0,ib=AC.createBuffer(2,n,AC.sampleRate);for(var c=0;c<2;c++){var d=ib.getChannelData(c),lp=0;for(var i=0;i<n;i++){lp+=((Math.random()*2-1)-lp)*.35;d[i]=lp*Math.pow(1-i/n,2.6)}}
 var rv=AC.createConvolver();rv.buffer=ib;var wet=AC.createGain();wet.gain.value=.6;rv.connect(wet);wet.connect(out);
 bus=AC.createGain();bus.connect(out);bus.connect(rv);
 var nb=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate),nd=nb.getChannelData(0);for(var j=0;j<nd.length;j++)nd[j]=Math.random()*2-1;NB=nb;return AC}
function noiseSrc(loop){var s=AC.createBufferSource();s.buffer=NB;s.loop=!!loop;return s}
function bell(){if(!audible()||!ac())return;var t=AC.currentTime;
 [[1,.5,5.5],[2.01,.3,4.2],[2.76,.18,3],[4.07,.1,2],[5.43,.06,1.4]].forEach(function(p){var o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=98*p[0];
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(p[1]*.55,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+p[2]);o.connect(g);g.connect(bus);o.start(t);o.stop(t+p[2]+.1)});
 var o2=AC.createOscillator(),g2=AC.createGain();o2.frequency.setValueAtTime(90,t);o2.frequency.exponentialRampToValueAtTime(44,t+.45);g2.gain.setValueAtTime(.5,t);g2.gain.exponentialRampToValueAtTime(.0001,t+.7);o2.connect(g2);g2.connect(bus);o2.start(t);o2.stop(t+.8)}
function ambStart(){if(amb||!audible()||!ac())return;var t=AC.currentTime,g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11,t+1.8);g.connect(bus);
 var lpf=AC.createBiquadFilter();lpf.type='lowpass';lpf.frequency.value=190;lpf.Q.value=1.2;lpf.connect(g);
 var lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.13;lg.gain.value=70;lfo.connect(lg);lg.connect(lpf.frequency);lfo.start(t);
 var os=[55,55.7,82.4].map(function(f,i){var o=AC.createOscillator();o.type=i<2?'sawtooth':'triangle';o.frequency.value=f;o.connect(lpf);o.start(t);return o});
 var ns=noiseSrc(true),bp=AC.createBiquadFilter(),ng=AC.createGain();bp.type='bandpass';bp.frequency.value=520;bp.Q.value=.8;ng.gain.value=.05;ns.connect(bp);bp.connect(ng);ng.connect(g);ns.start(t);
 var wl=AC.createOscillator(),wg=AC.createGain();wl.frequency.value=.09;wg.gain.value=180;wl.connect(wg);wg.connect(bp.frequency);wl.start(t);
 amb={g:g,stop:function(){var n=AC.currentTime;try{g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(0,n+1.1);setTimeout(function(){os.forEach(function(o){try{o.stop()}catch(e){}});try{ns.stop();lfo.stop();wl.stop()}catch(e){}},1300)}catch(e){}}}}
function ambStop(){if(amb){amb.stop();amb=null}}
var VOW={a:[700,1100],e:[500,1700],i:[300,2200],o:[450,800],u:[320,700]},VK='aeiou';
function murmur(ch){if(!audible()||!AC||!bus)return;var now=AC.currentTime;if(now-lastV<.088||!/\S/.test(ch))return;lastV=now;
 var low=ch.toLowerCase(),v=VOW[low],cons=!v;if(cons){v=VOW[VK.charAt(low.charCodeAt(0)%5)]}
 var f0=66+(low.charCodeAt(0)%7)*3,amp=cons?.2:.34,d=.15;
 var sum=AC.createGain();sum.gain.setValueAtTime(0,now);sum.gain.linearRampToValueAtTime(amp,now+.025);sum.gain.exponentialRampToValueAtTime(.0001,now+d);
 [[v[0],9,1],[v[1],11,.55]].forEach(function(f){var b=AC.createBiquadFilter(),g=AC.createGain();b.type='bandpass';b.frequency.value=f[0];b.Q.value=f[1];g.gain.value=f[2];b.connect(g);g.connect(sum);
  [1,1.012].forEach(function(det){var o=AC.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f0*det*1.06,now);o.frequency.exponentialRampToValueAtTime(f0*det*.93,now+d);o.connect(b);o.start(now);o.stop(now+d+.05)})});
 var ns=noiseSrc(false),nb=AC.createBiquadFilter(),ng=AC.createGain();nb.type='bandpass';nb.frequency.value=v[1]*1.25;nb.Q.value=1.4;ng.gain.setValueAtTime(.0001,now);ng.gain.linearRampToValueAtTime(.07,now+.02);ng.gain.exponentialRampToValueAtTime(.0001,now+d);ns.connect(nb);nb.connect(ng);ng.connect(sum);ns.start(now,Math.random()*2);ns.stop(now+d+.05);
 sum.connect(bus)}
function draw(){if(!audible()||!ac())return;var t=AC.currentTime,ns=noiseSrc(false),hp=AC.createBiquadFilter(),g=AC.createGain();hp.type='highpass';hp.frequency.setValueAtTime(1800,t);hp.frequency.exponentialRampToValueAtTime(9000,t+.5);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.12);g.gain.exponentialRampToValueAtTime(.0001,t+.6);ns.connect(hp);hp.connect(g);g.connect(bus);ns.start(t,Math.random()*2);ns.stop(t+.65);
 [2093,3136].forEach(function(f,k){var o=AC.createOscillator(),og=AC.createGain();o.frequency.value=f;og.gain.setValueAtTime(0,t+.3);og.gain.linearRampToValueAtTime(.08,t+.32);og.gain.exponentialRampToValueAtTime(.0001,t+1.6+k*.3);o.connect(og);og.connect(bus);o.start(t+.3);o.stop(t+2.2)})}
/* ---- the bubble ---- */
var rg=null,tx,sr,row,typeT=null,shown=false,done=false,armed=true,declined=false,portrait='',timers=[],page=null,pageLast=null;
function later(fn,ms){var t=setTimeout(fn,ms);timers.push(t);return t}
function build(){if(rg)return;
 rg=document.createElement('div');rg.id='rg';rg.setAttribute('role','group');rg.setAttribute('aria-label','The ronin');
 rg.innerHTML='<div class="rg-dim"></div><div class="rg-fig" aria-hidden="true"><img alt="" decoding="async"></div><div class="rg-bub"><span class="rg-nm">The Ronin</span><div class="rg-tx" id="rgTx" aria-hidden="true"></div><span class="rg-sr" id="rgSr" role="status"></span><div class="rg-row" id="rgRow"><button type="button" class="rg-yes" id="rgYes">'+YES+'</button><button type="button" class="rg-no" id="rgNo">'+NO+'</button></div></div>';
 body.appendChild(rg);tx=rg.querySelector('#rgTx');sr=rg.querySelector('#rgSr');row=rg.querySelector('#rgRow');
 if(portrait)rg.querySelector('img').src='data:image/webp;base64,'+portrait;
 rg.querySelector('#rgYes').addEventListener('click',accept);rg.querySelector('#rgNo').addEventListener('click',decline)}
function type(html,cb){clearInterval(typeT);tx.innerHTML='';var tmp=document.createElement('div');tmp.innerHTML=html;var plain=tmp.textContent;sr.textContent=plain;
 if(reduce){tx.innerHTML=html;if(cb)cb();return}
 var i=0;tx.classList.add('type');typeT=setInterval(function(){i++;tx.textContent=plain.slice(0,i);murmur(plain.charAt(i-1));if(i>=plain.length){clearInterval(typeT);tx.classList.remove('type');tx.innerHTML=html;if(cb)cb()}},34)}
function hide(){if(!rg||!shown)return;shown=false;timers.forEach(clearTimeout);timers=[];clearInterval(typeT);ambStop();rg.classList.add('out');rg.classList.remove('in');
 setTimeout(function(){if(!shown)rg.classList.remove('on','out')},900)}
function show(){if(shown||declined||page&&page.classList.contains('on'))return;build();shown=true;done=false;armed=false;var n=seen();ev('ronin_shown',{v:n?'return':'first'});
 row.classList.remove('on');tx.innerHTML='';rg.classList.remove('out');rg.classList.add('on');
 requestAnimationFrame(function(){requestAnimationFrame(function(){rg.classList.add('in')})});
 bell();ambStart();
 later(function(){var L=n?LINES.back:LINES.first;type(L[0],function(){row.classList.add('on')})},900)}
function decline(){if(!shown)return;declined=true;ev('ronin_decline');mark();clearInterval(typeT);row.classList.remove('on');type('Then go in peace\u2026 the gate awaits.',function(){later(hide,1300)})}
function accept(){if(!shown||done)return;done=true;ev('ronin_accept');mark();clearInterval(typeT);row.classList.remove('on');draw();
 type('Follow the blade\u2026 the <b>scrolls</b> open.',function(){later(function(){hide();openPage()},700)})}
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
 /* called every frame by the projects bridge: k = how near the camera is to the ronin (0..1), dz = metres before him (positive = still approaching) */
 tick:function(k,dz){
  if(dz>18)armed=true;
  if(!shown){if(armed&&!declined&&k>.28&&dz>0)show()}
  else if(dz<-7&&!done)hide()},
 open:function(){hide();openPage()}};
/* a quiet way back in: after the walk, and in the plain list when WebGL is off */
function more(){var l=panel.querySelector('.pb-list');if(!l||l.querySelector('.rg-more'))return;var b=document.createElement('button');b.type='button';b.className='rg-more';b.textContent='UI projects';b.addEventListener('click',function(){openPage()});l.appendChild(b)}
more();
/* leaving the Projects chapter closes everything */
new MutationObserver(function(){if(shown&&panel.hasAttribute('inert'))hide();if(panel.hasAttribute('inert'))closePage()}).observe(panel,{attributes:true,attributeFilter:['inert']});
if(window.__jtData)window.__jtData('roninPortrait').then(function(b){portrait=(b||'').trim();if(rg&&portrait)rg.querySelector('img').src='data:image/webp;base64,'+portrait}).catch(function(){});
})();
