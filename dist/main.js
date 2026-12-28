const $ = s => document.querySelector(s)
const palette = ['#365ce6','#08a187','#ee8434','#944ec6','#db416c']
const metrics = {rp90:'Rank points out of 90 · 10th percentile',rp70:'Estimated points out of 70 · 10th percentile',gpa:'Polytechnic GPA · 10th percentile',intake:'Programme places'}
const data = await fetch('data/igp.json').then(r=>r.json()).catch(()=>{
  $('#graph').textContent='Could not load the archive. Refresh to retry.'
  return []
})
const years = [...new Set(data.map(r=>r.year))].sort()
const last = years.at(-1)
const programmes = []
for(const row of data){
  let p=programmes.find(p=>p.uni===row.uni && p.name===row.name)
  if(!p) {
    p={...row, id:programmes.length, rows:{}, short:row.name.replace(/^Computing \((.*)\)$/, '$1')}
    programmes.push(p)
  }
  p.rows[row.year]=row
}
const selected = new Map()
let scope='All', metric='rp90', period=0
const ay = y=>'AY '+y+'/'+String(y+1).slice(-2)
const name = p=> p.uni+' · '+p.short
const fmt=(v,k=metric)=>v==null?'—':k==='gpa'?v.toFixed(2):v.toLocaleString('en-SG')
const dot=c=>'<i style="--c:'+c+'"></i>'
$('#range').textContent=ay(years[0])+' – '+ay(last)
$('#year').innerHTML=[...years].reverse().map(y=>'<option value="'+y+'">'+ay(y)+'</option>').join('')
function toggle(p){
  if(selected.has(p)) selected.delete(p)
  else if(selected.size<5)selected.set(p,palette.find(c=>![...selected.values()].includes(c)))
  else {$('#count').textContent='Remove a programme first';return}
  render()
}
function list(){
  const q=$('#find').value.toLowerCase().trim().split(/\s+/)
  const options=programmes.filter(p=>(scope==='All'||scope===p.uni)&&q.every(t=>(p.uni+' '+p.name+' '+p.faculty).toLowerCase().includes(t)))
  options.sort((a,b)=>Number(selected.has(b))-Number(selected.has(a)) || a.short.localeCompare(b.short))
  $('#list').innerHTML=options.map(p=>'<button class="item" data-id="'+p.id+'" aria-pressed="'+selected.has(p)+'" style="--c:'+selected.get(p)+'"><span class="check">'+(selected.has(p)?'✓':'')+'</span><span>'+p.short+'<small>'+p.uni+'</small></span></button>').join('')||'<p>No matching programmes.</p>'
  $('#count').textContent=selected.size+' of 5 selected'
  document.querySelectorAll('#schools button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===scope))
}
function table(){
  const yr=$('#year').value
  $('tbody').innerHTML=[...selected].map(([p,c])=>'<tr><td>'+dot(c)+name(p)+'</td>'+['grade',...Object.keys(metrics)].map(k=>'<td class="'+(metric===k?'hi':'')+'">'+fmt(p.rows[yr]?.[k],k)+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="6">Select a programme to compare.</td></tr>'
}
function chart(){
  const svg=$('#chart'), w=svg.clientWidth,h=svg.clientHeight, tip=$('#tip')
  tip.hidden=true
  const dates=years.slice(-period)
  const values=[...selected.keys()].flatMap(p=>dates.map(t=>p.rows[t]?.[metric])).filter(v=>v!=null)
  const lo=Math.min(...values),hi=Math.max(...values)
  if(!values.length){
    svg.innerHTML='<text x="50%" y="50%" text-anchor="middle" fill="#626e84">'+(selected.size?'No data in this range':'Select a programme to begin')+'</text>'
    svg.onclick=svg.onpointermove=null
    return
  }
  const tick=([.02,.05,.1,.2,.5,1,2.5,5,10,20,50,100,200,500,1000].find(v=>v>=Math.max((hi-lo)/5,metric==='gpa'?.02:metric==='intake'?1:1.25))||2000)
  const lower=Math.max(0,(Math.floor(lo/tick)-(lo%tick<tick*.2?1:0))*tick)
  const upper=Math.ceil(hi/tick)*tick+tick*.45
  const left=metric==='gpa'||metric==='intake'?46:36
  const x=i=>left+(w-left-20)*i/(dates.length-1)
  const y=v=>h-36-(h-47)*(v-lower)/(upper-lower)
  const label=(x,y,t,a)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" fill="#707c92" font-size="13">'+t+'</text>'
  let markup=''
  for(let n=lower;n<upper;n+=tick){
    if(metric==='gpa'&&n>4.001)break
    markup+='<path d="M'+left+' '+y(n)+'H'+(w-20)+'" stroke="#dce2ed" stroke-dasharray="4 4"/>'+label(left-10,y(n)+5,fmt(+n.toFixed(2)),'end')
  }
  dates.forEach((t,i)=>{if(w>575||i===dates.length-1||((dates.length-1-i)%Math.ceil(dates.length*47/(w-40))===0))markup+=label(x(i),h-6,t,'middle')})
  for(const [p,c] of selected){
    let d='',dots='',op='M'
    dates.forEach((t,i)=>{
      const v=p.rows[t]?.[metric]
      if(v==null){op='M';return}
      d+=op+x(i)+' '+y(v);op='L'
      dots+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="4.25" fill="white" stroke="'+c+'" stroke-width="2.5"/>'
    })
    markup+='<path fill="none" stroke="'+c+'" stroke-width="3" stroke-linejoin="round" d="'+d+'"/>'+dots
  }
  svg.innerHTML=markup+'<line id="guide" stroke="#8792aa" stroke-dasharray="3 4" y1="6" y2="'+(h-34)+'" visibility="hidden"/>'
  function point(e){
    const i=Math.max(0,Math.min(dates.length-1,Math.round((e.clientX-svg.getBoundingClientRect().left-left)/(x(1)-x(0)))))
    const t=dates[i], guide=$('#guide')
    guide.setAttribute('x1',x(i));guide.setAttribute('x2',x(i));guide.setAttribute('visibility','visible')
    tip.innerHTML=ay(t)+[...selected].map(([p,c])=>'<div>'+dot(c)+name(p)+' <b>'+fmt(p.rows[t]?.[metric])+'</b></div>').join('')
    tip.hidden=false;tip.style.left=Math.max(0,x(i)+tip.offsetWidth+15>w?x(i)-tip.offsetWidth-12:x(i)+12)+'px'
    return t
  }
  svg.onpointermove=point
  svg.onclick=e=>{$('#year').value=point(e);table()}
  svg.onpointerleave=()=>{tip.hidden=true;$('#guide')?.setAttribute('visibility','hidden')}
}
function render(){
  $('#legend').innerHTML=[...selected].map(([p,c])=>'<button data-id="'+p.id+'" title="Remove from comparison">'+dot(c)+name(p)+' <span>×</span></button>').join('')
  $('#caption').textContent=metrics[metric]
  document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',metric===b.dataset.m))
  document.querySelectorAll('[data-y]').forEach(b=>b.setAttribute('aria-pressed',period===+b.dataset.y))
  list();table();chart()
}
function reset(){
  selected.clear()
  programmes.filter(p=>p.short==='Computer Science').forEach((p,i)=>selected.set(p,palette[i]))
  scope='All';metric='rp90';period=0;$('#year').value=last;$('#find').value='';$('#list').scrollTop=0;render()
}
$('#year').onchange=table
$('#find').oninput=()=>{list();$('#list').scrollTop=0}
$('#schools').onclick=e=>{if(e.target.matches('button')){scope=e.target.textContent;list();$('#list').scrollTop=0}}
$('#clear').onclick=()=>{selected.clear();render()}
$('#reset').onclick=reset
$('#method').onclick=()=>$('#info').showModal()
$('#download').onclick=()=>$('#exports').showModal()
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.m){metric=b.dataset.m;render()}
  if(b.dataset.y){period=+b.dataset.y;render()}
  if(b.dataset.id)toggle(programmes[+b.dataset.id])
})
if(data.length){reset();new ResizeObserver(chart).observe($('#graph'))}
