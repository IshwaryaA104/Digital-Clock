(function(){
var $=function(i){return document.getElementById(i)};
var pad=function(n,l){return String(n).padStart(l||2,'0')};
var root=document.documentElement;
var S={is24:false,secs:true,analog:false,theme:'mint',zones:['America/New_York','Europe/London','Asia/Tokyo'],alarms:[]};
try{var raw=localStorage.getItem('clock-v2');if(raw)Object.assign(S,JSON.parse(raw))}catch(e){}
function save(){try{localStorage.setItem('clock-v2',JSON.stringify(S))}catch(e){}}
function applyTheme(){if(S.theme==='mint')root.removeAttribute('data-theme');else root.setAttribute('data-theme',S.theme);$('theme').value=S.theme}

/* tabs */
document.querySelectorAll('nav button').forEach(function(b){b.addEventListener('click',function(){
  document.querySelectorAll('nav button').forEach(function(x){x.classList.toggle('on',x===b)});
  document.querySelectorAll('main section').forEach(function(s){s.classList.toggle('on',s.id===b.dataset.tab)});
})});

/* analog face */
var NS='http://www.w3.org/2000/svg',an=$('analog');
function el(n,a){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);return e}
an.appendChild(el('circle',{r:96,fill:'none',stroke:'var(--dim)','stroke-width':3}));
for(var i=0;i<60;i++){var big=i%5===0,a=i*6*Math.PI/180;
  an.appendChild(el('line',{x1:Math.sin(a)*(big?80:88),y1:-Math.cos(a)*(big?80:88),x2:Math.sin(a)*92,y2:-Math.cos(a)*92,stroke:big?'var(--ink)':'var(--dim)','stroke-width':big?3:1.5}))}
var hh=el('line',{y2:-50,stroke:'var(--ink)','stroke-width':5,'stroke-linecap':'round'}),
    mh=el('line',{y2:-72,stroke:'var(--ink)','stroke-width':3,'stroke-linecap':'round'}),
    sh=el('line',{y1:12,y2:-80,stroke:'var(--accent)','stroke-width':1.5});
[hh,mh,sh].forEach(function(h){an.appendChild(h)});an.appendChild(el('circle',{r:4,fill:'var(--accent)'}));

/* clock */
function fmtZone(tz,d){return new Intl.DateTimeFormat([], {timeZone:tz,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:!S.is24}).format(d)}
function tick(){
  var d=new Date(),h=d.getHours(),m=d.getMinutes(),s=d.getSeconds(),ap='';
  if(!S.is24){ap=h>=12?'PM':'AM';h=h%12||12}
  $('h').textContent=pad(h);$('m').textContent=pad(m);$('s').textContent=pad(s);$('ap').textContent=ap;
  document.querySelectorAll('.colon').forEach(function(c){c.classList.toggle('off',s%2===1)});
  document.querySelector('.s').style.display=S.secs?'':'none';
  $('digital').style.display=S.analog?'none':'flex';an.classList.toggle('on',S.analog);
  hh.setAttribute('transform','rotate('+((d.getHours()%12)*30+m*.5)+')');
  mh.setAttribute('transform','rotate('+(m*6+s*.1)+')');
  sh.setAttribute('transform','rotate('+(s*6)+')');sh.style.display=S.secs?'':'none';
  $('date').textContent=d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('zone').textContent=Intl.DateTimeFormat().resolvedOptions().timeZone;
  $('fmt').textContent=S.is24?'12-hour':'24-hour';
  $('secs').textContent=S.secs?'Hide seconds':'Show seconds';
  $('face').textContent=S.analog?'Digital face':'Analog face';
  document.title=pad(h)+':'+pad(m)+(S.secs?':'+pad(s):'')+' '+ap;
  renderWorld(d);checkAlarms(d);
}
$('fmt').onclick=function(){S.is24=!S.is24;save();tick()};
$('secs').onclick=function(){S.secs=!S.secs;save();tick()};
$('face').onclick=function(){S.analog=!S.analog;save();tick()};
$('theme').onchange=function(){S.theme=this.value;save();applyTheme()};

/* world clocks */
var allZones=(Intl.supportedValuesOf?Intl.supportedValuesOf('timeZone'):['UTC','America/New_York','Europe/London','Asia/Kolkata','Asia/Tokyo','Australia/Sydney']);
allZones.forEach(function(z){var o=document.createElement('option');o.value=z;o.textContent=z.replace(/_/g,' ');$('zsel').appendChild(o)});
$('zsel').value=allZones.indexOf('Asia/Kolkata')>-1?'Asia/Kolkata':allZones[0];
$('zadd').onclick=function(){var z=$('zsel').value;if(S.zones.indexOf(z)<0){S.zones.push(z);save();wKey=''}};
var wKey='';
function renderWorld(d){
  var ul=$('zlist'),key=S.zones.join('|');
  if(key!==wKey){ul.innerHTML='';S.zones.forEach(function(z){
    var li=document.createElement('li');li.dataset.z=z;
    li.innerHTML='<div><strong></strong><small></small></div><div style="display:flex;gap:10px;align-items:center"><span class="t"></span><button class="x" aria-label="Remove">✕</button></div>';
    li.querySelector('strong').textContent=z.split('/').pop().replace(/_/g,' ');
    li.querySelector('button').onclick=function(){S.zones=S.zones.filter(function(q){return q!==z});save()};
    ul.appendChild(li)});wKey=key}
  ul.querySelectorAll('li').forEach(function(li){var z=li.dataset.z;
    li.querySelector('.t').textContent=fmtZone(z,d);
    li.querySelector('small').textContent=new Intl.DateTimeFormat(undefined,{timeZone:z,weekday:'short',day:'numeric',month:'short'}).format(d)})}

/* alarms + sound */
var actx,beepId;
function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();
  var o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;o.connect(g);g.connect(actx.destination);
  g.gain.setValueAtTime(.2,actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+.4);o.start();o.stop(actx.currentTime+.4)}catch(e){}}
function ring(title,msg){$('rt').textContent=title;$('rm').textContent=msg;$('ring').classList.add('on');beep();clearInterval(beepId);beepId=setInterval(beep,800)}
$('rstop').onclick=function(){clearInterval(beepId);$('ring').classList.remove('on')};
function renderAlarms(){
  var ul=$('alist');ul.innerHTML='';$('aempty').style.display=S.alarms.length?'none':'block';
  S.alarms.forEach(function(a,i){var li=document.createElement('li');
    li.innerHTML='<div><span class="t"></span><small></small></div><div style="display:flex;gap:8px"><button class="tg"></button><button class="x" aria-label="Delete">✕</button></div>';
    li.querySelector('.t').textContent=a.time;li.querySelector('small').textContent=a.label||'Alarm';
    var tg=li.querySelector('.tg');tg.textContent=a.on?'On':'Off';
    tg.onclick=function(){a.on=!a.on;save();renderAlarms()};
    li.querySelector('.x').onclick=function(){S.alarms.splice(i,1);save();renderAlarms()};
    ul.appendChild(li)})}
$('aadd').onclick=function(){var t=$('atime').value;if(!t){$('atime').focus();return}
  S.alarms.push({time:t,label:$('alabel').value.trim(),on:true,last:''});$('alabel').value='';save();renderAlarms()};
function checkAlarms(d){var now=pad(d.getHours())+':'+pad(d.getMinutes()),day=d.toDateString()+now;
  S.alarms.forEach(function(a){if(a.on&&a.time===now&&a.last!==day){a.last=day;save();ring('Alarm '+a.time,a.label||'Time is up')}})}

/* stopwatch */
var sw={run:false,t0:0,acc:0,laps:[]};
function swMs(){return sw.acc+(sw.run?performance.now()-sw.t0:0)}
function fmtSW(ms){return pad(Math.floor(ms/60000))+':'+pad(Math.floor(ms/1000)%60)+'.'+pad(Math.floor(ms/10)%100)}
function swDraw(){$('swd').textContent=fmtSW(swMs());requestAnimationFrame(swDraw)}
$('swgo').onclick=function(){if(sw.run){sw.acc+=performance.now()-sw.t0;sw.run=false}else{sw.t0=performance.now();sw.run=true}$('swgo').textContent=sw.run?'Pause':(sw.acc?'Resume':'Start')};
$('swlap').onclick=function(){if(!sw.run)return;var t=swMs(),prev=sw.laps.length?sw.laps[0].t:0;sw.laps.unshift({t:t,d:t-prev});drawLaps()};
$('swrst').onclick=function(){sw={run:false,t0:0,acc:0,laps:[]};$('swgo').textContent='Start';drawLaps()};
function drawLaps(){var ul=$('laps');ul.innerHTML='';sw.laps.forEach(function(l,i){var li=document.createElement('li');
  li.innerHTML='<span></span><span class="t" style="font-size:1.1rem"></span><span></span>';
  li.children[0].textContent='Lap '+(sw.laps.length-i);li.children[1].textContent='+'+fmtSW(l.d);li.children[2].textContent=fmtSW(l.t);ul.appendChild(li)})}
swDraw();

/* timer */
var tm={run:false,end:0,left:300000};
function tmSet(){var v=(Math.max(0,+$('tmin').value||0)*60+Math.min(59,Math.max(0,+$('tsec').value||0)))*1000;tm.left=v;tmDraw()}
function tmDraw(){var ms=tm.run?Math.max(0,tm.end-Date.now()):tm.left,s=Math.ceil(ms/1000);
  $('tmd').textContent=pad(Math.floor(s/3600))+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60)}
$('tmin').oninput=$('tsec').oninput=function(){if(!tm.run)tmSet()};
$('tgo').onclick=function(){
  if(tm.run){tm.left=Math.max(0,tm.end-Date.now());tm.run=false;$('tgo').textContent='Resume'}
  else if(tm.left>0){tm.end=Date.now()+tm.left;tm.run=true;$('tgo').textContent='Pause'}tmDraw()};
$('trst').onclick=function(){tm.run=false;$('tgo').textContent='Start';tmSet()};
setInterval(function(){tmDraw();if(tm.run&&Date.now()>=tm.end){tm.run=false;tm.left=0;$('tgo').textContent='Start';ring('Timer finished','Your countdown has reached zero.')}},200);

applyTheme();renderAlarms();tmSet();tick();
setTimeout(function(){tick();setInterval(tick,1000)},1000-(Date.now()%1000));
})();
