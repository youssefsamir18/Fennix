// Fennix, the fennec fox. The mood is chosen by decide() from the REAL numbers; render() only draws it.
// The 7 faces themselves live in index.html (SVG) and style.css (class "mood-xxx" on <svg id="fox">).
const SAYS={happy:"Everything is calm. Let's go explore the dunes!",tired:"Phew... the CPU is working me hard. I need a nap.",
 hungry:"My tummy is empty. Feed me some disk space!",feverish:"I'm burning up! Something inside is overheating.",
 scared:"Eek! My big ears heard an intruder!",worried:"Hmm... trouble may arrive within 30 minutes.",
 sleeping:"zzz... nobody is using me, so I nap."};
const COL={happy:'#4f9a62',tired:'#b39066',hungry:'#e98a3c',feverish:'#d9453a',scared:'#8b6fcf',worried:'#d4b23a',sleeping:'#5b86b8'};
const MOODS=Object.keys(SAYS);   // the seven moods, in the order shown on the page
const HINT={happy:'all values are normal',tired:'CPU or load is high',hungry:'disk is almost full',feverish:'too hot / zombie processes',
 scared:'the guard heard something',worried:'the brain sees trouble coming',sleeping:'idle for a few minutes'};
const BEEP={happy:520,tired:300,hungry:260,feverish:700,scared:900,worried:420,sleeping:200};
// key, name, unit, max value for the ring gauge, where it is shown (L/R/B = left, right, below)
const METRICS=[['cpu','CPU','%',100,'L'],['mem','RAM','%',100,'L'],['disk','Disk','%',100,'R'],['temp','Temperature','C',100,'R'],
 ['load','Load average','',8,'B'],['zomb','Zombie processes','',10,'B']];
const MAXV=Object.fromEntries(METRICS.map(m=>[m[0],m[3]]));
let T={},lastMood=null,sound=false,ac,preview=null;   // preview = {mood, until}: a mood the visitor clicked

// ---------- the decision (unchanged from the original project) ----------
function decide(R,g,p){
  const r=R[R.length-1];
  if(g&&r.ts-g.ts<T.SCARED_SECONDS)return['scared',g.msg];
  if(r.temp!==null&&r.temp>=T.TEMP_FEVER)return['feverish','temperature '+r.temp+'C'];
  if(r.zomb>=T.ZOMBIE_FEVER)return['feverish',r.zomb+' zombie processes'];
  if(r.disk>=T.DISK_HUNGRY)return['hungry','disk '+r.disk+'% full'];
  if(r.cpu>=T.CPU_TIRED||r.load>=T.LOAD_TIRED)return['tired','CPU '+r.cpu+'%, load '+r.load];
  if(p&&p.mood==='worried'&&r.ts-p.ts<2*T.BRAIN_EVERY+10)return['worried',p.reason];
  const N=T.SLEEP_SAMPLES;
  if(R.length>=N&&R.slice(-N).every(x=>x.cpu<T.SLEEP_CPU))return['sleeping','idle for '+Math.round(N*T.INTERVAL/60)+' min'];
  return['happy','everything is below the warning levels'];
}
function beep(m){
  if(!sound)return; ac=ac||new AudioContext();
  const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=BEEP[m];g.gain.value=.08;
  o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.25);
}

// ---------- building the page (runs once) ----------
function statCard(k,n,u,small){const d=document.createElement('div');d.className='stat'+(small?' small':'');d.id='s-'+k;
  d.innerHTML='<svg class="ring" viewBox="0 0 72 72"><circle class="bg" cx="36" cy="36" r="32"/><circle class="fg" id="f-'+k+'" cx="36" cy="36" r="32"/></svg>'+
    '<div class="txt"><span class="name">'+n+'</span><b id="v-'+k+'">-</b><small id="w-'+k+'"></small></div>';return d}
METRICS.forEach(([k,n,u,,where])=>{
  $(where==='L'?'stats-left':where==='R'?'stats-right':'bars').append(statCard(k,n,u,where==='B'))});
MOODS.forEach(m=>{const c=document.createElement('div');c.className='chip';c.id='chip-'+m;
  c.innerHTML='<span><i style="background:'+COL[m]+'"></i><b>'+m+'</b></span><small>'+HINT[m]+'</small>';
  c.onclick=()=>{preview={mood:m,until:Date.now()+6000};tick()};$('chips').append(c)});

// ---------- drawing ----------
function setFox(m){
  $('fox').setAttribute('class','fox mood-'+m);
  document.documentElement.style.setProperty('--c',COL[m]);
  MOODS.forEach(x=>$('chip-'+x).classList.toggle('on',x===m));
}
function warnLevel(k){   // threshold that makes this metric "hot" (red) on the page
  return {cpu:T.CPU_TIRED,disk:T.DISK_HUNGRY,temp:T.TEMP_FEVER,load:T.LOAD_TIRED,zomb:T.ZOMBIE_FEVER}[k];
}
function renderStats(r){
  METRICS.forEach(([k,,u])=>{const v=r[k],w=warnLevel(k);
    $('v-'+k).textContent=v===null?'n/a (VM)':v+u;
    $('f-'+k).style.strokeDashoffset=v===null?201:201*(1-Math.min(1,v/MAXV[k]));
    $('w-'+k).textContent=w!==undefined?'warns at '+w+u:'';
    $('s-'+k).classList.toggle('hot',v!==null&&w!==undefined&&v>=w)});
}
function renderHistory(R){
  const W=900,H=220,n=R.length,x=i=>(i*W/Math.max(n-1,1)).toFixed(1);
  const K=[['cpu','CPU','#e98a3c'],['mem','RAM','#1f3d2f'],['disk','Disk','#8a5a2b']];
  const grid=[25,50,75].map(p=>'<line x1="0" x2="'+W+'" y1="'+(H-10-p*(H-20)/100)+'" y2="'+(H-10-p*(H-20)/100)+'"/>').join('');
  $('hist').innerHTML=grid+K.map(([k,,c])=>'<polyline stroke="'+c+'" points="'+R.map((r,i)=>x(i)+','+(H-10-r[k]*(H-20)/100).toFixed(1)).join(' ')+'"/>').join('');
  $('hist-legend').innerHTML=K.map(([,nm,c])=>'<span><em style="background:'+c+'"></em>'+nm+' %</span>').join('');
  $('hist-range').textContent=hms(R[0].ts)+' to '+hms(R[n-1].ts)+' · '+n+' samples';
  // mood strip: run decide() on the history up to each sample (metrics only; guard and brain are live-only)
  const w=W/n;let cells='';
  for(let i=0;i<n;i++)cells+='<rect x="'+(i*w).toFixed(2)+'" width="'+(w+.6).toFixed(2)+'" height="26" fill="'+COL[decide(R.slice(Math.max(0,i-T.SLEEP_SAMPLES+1),i+1),null,null)[0]]+'"/>';
  $('timeline').innerHTML=cells;
  $('tl-legend').innerHTML=MOODS.map(m=>'<span><em style="background:'+COL[m]+'"></em>'+m+'</span>').join('');
}
function render(R,m,why,p){
  const r=R[R.length-1];
  setFox(m); renderStats(r);
  if($('mood').textContent!==m){   // restart the small "pop" animation when the mood changes
    $('mood').textContent=m;$('say').textContent=SAYS[m];
    ['mood','say'].forEach(i=>{$(i).parentElement.classList.remove('pop');void $(i).offsetWidth;$(i).parentElement.classList.add('pop')});
  }
  $('why').textContent=(preview?'preview mode · ':'because: ')+why;
  $('pred').textContent=p?p.reason:'The brain has not spoken yet.';
  const S=R.slice(-120),n=S.length;
  $('spark').innerHTML='<polyline stroke="'+COL[m]+'" points="'+S.map((x,i)=>(i*300/Math.max(n-1,1)).toFixed(1)+','+(58-x.cpu*.56).toFixed(1)).join(' ')+'"/>';
  if(lastMood&&lastMood!==m)beep(m); lastMood=m; document.title='Fennix · '+m;
}
async function tick(){
  await loadAll(); T=window.CFG||{};
  const R=rows(window.RECENT);
  if(!R.length){$('say').textContent='I cannot feel anything yet. Did you run ./start.sh ?';return}
  let [m,why]=decide(R,window.GUARD,window.BRAIN);
  // ?mood=scared in the address bar or a click on a mood chip shows that face for a moment (for demos). Normally never used.
  const q=new URLSearchParams(location.search).get('mood');
  if(q&&SAYS[q])preview={mood:q,until:Infinity};
  if(preview&&Date.now()>preview.until)preview=null;
  if(preview){m=preview.mood;why=HINT[m]}
  render(R,m,why,window.BRAIN);
  renderHistory(R);
  const ul=$('alerts');ul.textContent='';
  alertList().slice(-5).reverse().forEach(a=>{const li=document.createElement('li'),i=document.createElement('i'),d=document.createElement('span');
    d.className='dot';d.style.background=COL[a.mood]||'#999';i.textContent=hms(a.ts)+' '+a.src;li.append(d,i,a.mood+': '+a.msg);ul.append(li)});
  if(!ul.children.length)ul.innerHTML='<li>No alerts yet. Fennix is relaxed.</li>';
}
$('snd').onclick=()=>{sound=!sound;$('snd').textContent='Sound: '+(sound?'on':'off');if(sound)beep('happy')};
tick();setInterval(tick,3000);
