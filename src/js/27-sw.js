
/* Registers /sw.js (see public/sw.js) a few seconds after the page has loaded, so it never competes with the intro. HTTPS only; skipped on localhost so development is never served stale files; add ?nosw to opt out. */
(function(){
if(!('serviceWorker' in navigator))return;
var h=location.hostname;if(location.protocol!=='https:'||h==='localhost'||h==='127.0.0.1'||/[?&]nosw\b/.test(location.search))return;
function reg(){setTimeout(function(){navigator.serviceWorker.register('/sw.js',{scope:'/'}).then(function(){try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}}).catch(function(){})},3000)}
if(document.readyState==='complete')reg();else window.addEventListener('load',reg)})();
