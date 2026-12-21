(async()=>{
  await loadAll(); const R=rows(window.RECENT);
  if(!R.length){$('period').textContent='No data yet. Run ./start.sh first.';return}
  const A=alertList().filter(a=>a.ts>=R[0].ts);
  $('period').textContent=hms(R[0].ts)+' to '+hms(R[R.length-1].ts)+' ('+R.length+' samples)';
  const K=[['cpu','CPU %','#e98a3c'],['mem','Memory %','#1f3d2f'],['disk','Disk %','#8a5a2b'],['load','Load',''],['temp','Temp C',''],['zomb','Zombies','']];
  $('stats').innerHTML='<tr><th>Metric</th><th>Min</th><th>Average</th><th>Max</th></tr>'+K.map(([k,n])=>{
    const v=R.map(r=>r[k]).filter(x=>x!==null);if(!v.length)return'<tr><td>'+n+'</td><td colspan=3>n/a</td></tr>';
    return'<tr><td>'+n+'</td><td>'+Math.min(...v)+'</td><td>'+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1)+'</td><td>'+Math.max(...v)+'</td></tr>'}).join('');
  const W=900,H=220;
  $('chart').innerHTML=K.slice(0,3).map(([k,,c])=>'<polyline stroke="'+c+'" points="'+R.map((r,i)=>
    (i*W/Math.max(R.length-1,1)).toFixed(1)+','+(H-10-r[k]*(H-20)/100).toFixed(1)).join(' ')+'"/>').join('');
  $('legend').innerHTML=K.slice(0,3).map(([,n,c])=>'<span style="color:'+c+'">&#9632;</span> '+n).join(' &nbsp; ');
  const t=$('al');t.innerHTML='<tr><th>Time</th><th>Source</th><th>Mood</th><th>Message</th></tr>';
  A.slice(-15).reverse().forEach(a=>{const tr=t.insertRow();[hms(a.ts),a.src,a.mood,a.msg].forEach(x=>tr.insertCell().textContent=x)});
  if(!A.length)t.insertRow().insertCell().textContent='No alerts in this period.';
})();
