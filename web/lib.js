// The bash scripts write web/data/*.js files; we reload them with a script tag (works without a web server).
const $=i=>document.getElementById(i);
function load(n){return new Promise(r=>{const s=document.createElement('script');s.src='data/'+n+'.js?t='+Date.now();
  s.onload=s.onerror=()=>{s.remove();r()};document.head.append(s)})}
const loadAll=()=>Promise.all(['config','recent','brain','guard'].map(load));
function rows(t){return (t||'').trim().split('\n').slice(1).map(l=>{const f=l.split('|');
  return{ts:+f[0],cpu:+f[1],load:+f[2],mem:+f[3],disk:+f[4],temp:f[5]==='NA'?null:+f[5],zomb:+f[6]}}).filter(r=>r.ts>0)}
function alertList(){return (window.ALERTS||'').trim().split('\n').filter(Boolean).map(l=>{
  const [ts,src,mood,...m]=l.split('|');return{ts:+ts,src,mood,msg:m.join('|')}})}
const hms=ts=>new Date(ts*1000).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'});
