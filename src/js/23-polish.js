/* Polish layer: custom cursor + touch ripple, magnetic buttons, hover/click sounds. Everything is wrapped so a failure never affects the site. */
(function(){
'use strict';
var d=document,root=d.documentElement,
 fine=matchMedia('(hover:hover) and (pointer:fine)').matches&&!!(window.CSS&&CSS.supports&&CSS.supports('translate','1px 1px')),
 reduce=(window.__RM===true);

/* ---------- sound feedback (JSND only plays while the SND toggle is on) ---------- */
var SND='.nav a.l,.seal,.cta,.btn:not(.hold),#pbticks a,#pbticks button',lastS=0,hovEl=null;
function snd(k,v){try{var n=performance.now();if(n-lastS<90)return;lastS=n;if(window.JSND&&window.JSND.play)window.JSND.play(k,{vol:v})}catch(e){}}
d.addEventListener('pointerover',function(e){
 if(e.pointerType!=='mouse')return;
 var t=e.target.closest&&e.target.closest(SND);
 if(t&&t!==hovEl){hovEl=t;snd('hover',.5)}else if(!t){hovEl=null}
},{passive:true});
d.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest(SND);if(t)snd('tick',.8)},{passive:true});

/* ---------- touch ripple ---------- */
d.addEventListener('pointerdown',function(e){
 if(e.pointerType==='mouse'||reduce)return;
 try{var r=d.createElement('div');r.className='kc-rip';r.style.left=e.clientX+'px';r.style.top=e.clientY+'px';d.body.appendChild(r);setTimeout(function(){if(r.parentNode)r.parentNode.removeChild(r)},760)}catch(x){}
},{passive:true});

/* ---------- custom cursor: removed (it felt laggy on desktop); the normal system cursor is used everywhere ---------- */
var kc0=d.getElementById('kc');if(kc0&&kc0.parentNode)kc0.parentNode.removeChild(kc0);

/* ---------- magnetic buttons ---------- */
if(fine&&!reduce)try{
 var MAG='.cta,.btn:not(.hold),.seal,#snd',mEl=null,PULL=.22,MAXD=7;
 var cl=function(v){return Math.max(-MAXD,Math.min(MAXD,v))};
 var num=function(el,k){return parseFloat(el.style.getPropertyValue(k))||0};
 var release=function(el){
  var a=num(el,'--mx'),b=num(el,'--my');
  el.style.setProperty('--mx','0px');el.style.setProperty('--my','0px');
  try{el.animate([{translate:a+'px '+b+'px'},{translate:'0px 0px'}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'})}catch(e){}};
 d.addEventListener('pointermove',function(e){
  if(e.pointerType!=='mouse')return;
  var t=e.target.closest&&e.target.closest(MAG);
  if(mEl&&mEl!==t){release(mEl);mEl=null}
  if(!t)return;
  mEl=t;
  var r=t.getBoundingClientRect(),cx=r.left+r.width/2-num(t,'--mx'),cy=r.top+r.height/2-num(t,'--my');
  t.style.setProperty('--mx',cl((e.clientX-cx)*PULL)+'px');
  t.style.setProperty('--my',cl((e.clientY-cy)*PULL)+'px')},{passive:true});
 d.addEventListener('mouseleave',function(){if(mEl){release(mEl);mEl=null}});
}catch(e){}
})();
