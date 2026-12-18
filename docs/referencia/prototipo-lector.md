# Referencia: prototipo del lector (código original)

Copia íntegra del prototipo original (`lector-prototipo.html`, HTML + CSS + JS en un solo archivo). Se conserva como **referencia de comportamiento** para migrar la lógica a `src/motor/` (ver [../motor-lector.md](../motor-lector.md)). No se despliega.

Cómo usarlo: guardar el bloque como `.html` y abrirlo en un navegador.

Qué implementa: grupos de 2, 3 o 4 palabras; punto rojo en la unión de palabras; modo manual y automático (100 a 500 PPM); cronómetro y PPM; modo claro y oscuro; fuentes Nunito (interfaz) y Literata (lectura). Sus limitaciones conocidas están en [../motor-lector.md](../motor-lector.md), sección 6.

```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Lectura Veloz: prototipo del lector</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;800&family=Literata:wght@400;500&display=swap">
<style>
:root{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);
--bg:#f4f1ff;--card:#fff;--ink:#231f4f;--mut:#6a6590;--line:#e2dcfb;--pri:#6b4bff;--priink:#fff;--dot:#e5252a}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#15122e;--card:#1f1b42;--ink:#f1eeff;--mut:#a8a2d1;--line:#332e63;--pri:#8f78ff;--priink:#120d33;--dot:#ff5459}}
:root[data-theme="dark"]{--bg:#15122e;--card:#1f1b42;--ink:#f1eeff;--mut:#a8a2d1;--line:#332e63;--pri:#8f78ff;--priink:#120d33;--dot:#ff5459}
html{scroll-padding-top:env(safe-area-inset-top,0px)}
*,*::before,*::after{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:600 16px/1.4 Nunito,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.wrap{max-width:620px;margin:0 auto;padding:16px 16px 28px}
h1{font-size:24px;font-weight:800;margin:0 0 2px}
.sub{color:var(--mut);margin:0 0 14px;font-size:15px}
.panel{background:var(--card);border:2px solid var(--line);border-radius:20px;padding:14px;margin-bottom:12px}
.row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.lbl{color:var(--mut);font-size:15px}
.seg{display:flex;gap:6px}
.seg button{font:800 16px Nunito,system-ui,sans-serif;border:2px solid var(--line);background:transparent;color:var(--ink);border-radius:14px;padding:9px 16px;min-width:46px;cursor:pointer}
.seg button.on{background:var(--pri);color:var(--priink);border-color:var(--pri)}
#box{position:relative;font:400 17px/2.15 Literata,Georgia,serif;padding:8px 12px;cursor:pointer;user-select:none;-webkit-user-select:none}
.g{white-space:nowrap}
#dot{position:absolute;width:12px;height:12px;border-radius:50%;background:var(--dot);box-shadow:0 0 0 4px color-mix(in srgb,var(--dot) 25%,transparent);transition:left .14s ease,top .14s ease;display:none;pointer-events:none}
.timer{font:800 30px Nunito,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;border:0;border-radius:18px;padding:17px;font:800 19px Nunito,system-ui,sans-serif;background:var(--pri);color:var(--priink);cursor:pointer;box-shadow:0 4px 0 color-mix(in srgb,var(--pri) 60%,#000)}
.btn:active{transform:translateY(3px);box-shadow:0 1px 0 color-mix(in srgb,var(--pri) 60%,#000)}
.btn svg{width:22px;height:22px}
:focus-visible{outline:3px solid var(--dot);outline-offset:2px}
input[type=range]{width:100%;accent-color:var(--pri)}
#res{display:none;text-align:center}
#res b{font-size:32px;font-weight:800}
.note{color:var(--mut);font-size:14px;margin:6px 0 0}
@media (prefers-reduced-motion:reduce){#dot{transition:none}}
</style>
</head>
<body>
<div class="wrap">
  <h1>Lectura Veloz</h1>
  <p class="sub">Prototipo del lector. Capítulo 1: El reloj que no marcaba la hora</p>

  <div class="panel">
    <div class="row"><span class="lbl">Palabras por salto</span>
      <div class="seg" id="nseg"><button data-n="2" class="on">2</button><button data-n="3">3</button><button data-n="4">4</button></div></div>
    <div class="row" style="margin-top:12px"><span class="lbl">Modo</span>
      <div class="seg" id="mseg"><button data-m="man" class="on">Manual</button><button data-m="auto">Automático</button></div></div>
    <div id="spd" style="display:none;margin-top:12px">
      <div class="row"><span class="lbl">Velocidad</span><b id="ppmv">200 PPM</b></div>
      <input type="range" id="ppm" min="100" max="500" step="10" value="200" aria-label="Velocidad en palabras por minuto">
    </div>
  </div>

  <div class="panel"><div class="row"><span class="lbl">Tiempo</span><span class="timer" id="tm">0:00</span></div></div>

  <div class="panel" id="box" aria-live="off"></div>

  <div class="panel" id="res"></div>

  <button class="btn" id="go"></button>
  <p class="note" id="hint"></p>
</div>

<script>
var TEXT="Mateo llegó al colegio con las zapatillas empapadas y una sola idea en la cabeza: el reloj de la plaza se había detenido otra vez. Pero esta vez era distinto. Las manecillas marcaban las 3:17, la misma hora en que, hacía exactamente un año, la biblioteca del barrio se había quedado sin su libro más antiguo. —No es casualidad —susurró Lucía, su mejor amiga, mientras sacaba una libreta con la tapa llena de estrellas—. Alguien quiere que lo notemos. Los dos cruzaron la plaza corriendo. Al pie del reloj, medio escondido entre las hojas mojadas, brillaba un sobre pequeño. No tenía remitente. Solo una frase escrita con tinta plateada: «Si buscas la respuesta, mira donde el tiempo termina». Mateo y Lucía se miraron. Arriba, el reloj dio un chasquido, como si respirara.";
var words=TEXT.split(/\s+/), total=words.length;
var n=2, mode='man', gs=[], idx=0, started=false, run=false, done=false, acc=0, t0=0, tick=null, timer=null;
var $=function(id){return document.getElementById(id)};
var ARROW='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function fmt(ms){var s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function el(){return acc+(run?performance.now()-t0:0)}
function draw(){$('tm').textContent=fmt(el())}

function build(){
  var box=$('box'); box.innerHTML='<div id="dot"></div>'; gs=[];
  for(var i=0;i<total;i+=n){
    var s=document.createElement('span'); s.className='g';
    var ws=words.slice(i,i+n);
    ws.forEach(function(w,k){var x=document.createElement('span');x.className='w';x.textContent=w;s.appendChild(x);if(k<ws.length-1)s.appendChild(document.createTextNode(' '))});
    s.dataset.c=ws.length;
    gs.push(s); box.appendChild(s); box.appendChild(document.createTextNode(' '));
  }
}
function place(){
  var d=$('dot'), box=$('box');
  if(!started||!gs[idx]){d.style.display='none';return}
  var ws=gs[idx].children, k=ws.length, c=box.getBoundingClientRect(), r=gs[idx].getBoundingClientRect(), x;
  if(k%2===0){var a=ws[k/2-1].getBoundingClientRect(), b=ws[k/2].getBoundingClientRect(); x=(a.right+b.left)/2}
  else{var m=ws[(k-1)/2].getBoundingClientRect(); x=m.left+m.width/2}
  d.style.display='block';
  d.style.left=(x-c.left-box.clientLeft-6)+'px';
  d.style.top=(r.bottom-c.top-box.clientTop+1)+'px';
}
function label(){
  var t=done?'Leer otra vez':!started?'Empezar a leer':mode==='man'?'Siguiente':run?'Pausar':'Seguir';
  $('go').innerHTML='<span>'+t+'</span>'+(started&&!done&&mode==='man'?ARROW:'');
  $('hint').textContent=!started||done?'':mode==='man'?'También puedes tocar el texto para avanzar.':'El punto avanza solo al ritmo elegido.';
}
function start(){
  started=true;done=false;idx=0;acc=0;run=true;t0=performance.now();
  clearInterval(timer);timer=setInterval(draw,200);
  $('res').style.display='none';place();label();if(mode==='auto')sched();
}
function next(){if(idx<gs.length-1){idx++;place()}else finish()}
function sched(){
  clearTimeout(tick); if(!run||mode!=='auto'||done)return;
  var ppm=+$('ppm').value, ms=gs[idx].dataset.c/ppm*60000;
  tick=setTimeout(function(){next();if(!done)sched()},ms);
}
function finish(){
  if(run){acc+=performance.now()-t0;run=false}
  done=true;clearTimeout(tick);clearInterval(timer);draw();
  var ppm=Math.round(total/(acc/60000));
  $('res').innerHTML='<div class="lbl">Leíste '+total+' palabras en '+fmt(acc)+'</div><b>'+ppm+' PPM</b><p class="note">En el curso, la velocidad efectiva también tendrá en cuenta tu comprensión.</p>';
  $('res').style.display='block';$('dot').style.display='none';label();
}
function reset(){
  clearTimeout(tick);clearInterval(timer);
  started=false;run=false;done=false;acc=0;idx=0;
  build();draw();$('res').style.display='none';label();
}
$('go').onclick=function(){
  if(!started||done){if(done)reset();start();return}
  if(mode==='man'){next();return}
  if(run){acc+=performance.now()-t0;run=false;clearTimeout(tick)}
  else{run=true;t0=performance.now();sched()}
  label();
};
$('box').onclick=function(){if(started&&!done&&mode==='man')next()};
function seg(id,fn){
  $(id).onclick=function(e){
    var b=e.target.closest('button'); if(!b)return;
    [].forEach.call($(id).children,function(x){x.classList.remove('on')});
    b.classList.add('on'); fn(b);
  };
}
seg('nseg',function(b){n=+b.dataset.n;reset()});
seg('mseg',function(b){mode=b.dataset.m;$('spd').style.display=mode==='auto'?'block':'none';reset()});
$('ppm').oninput=function(){$('ppmv').textContent=this.value+' PPM'};
window.addEventListener('resize',place);
window.addEventListener('load',place);
reset();
</script>
</body>
</html>
```
