'use strict'
const importedKyiv={}
const events=Object.values(D).flatMap(d=>d.district.map(e=>({...e,date:d.date})))
const types={h:'Hymn',p:'Prokeimen',a:'Alleluia',e:'Epistle',g:'Gospel',r:'Reading',c:'Communion',v:'Vespers'}
let saved={drafts:{},passages:{}},key,rows,model
try{saved=JSON.parse(localStorage.getItem('okanagan3'))||saved}catch{}
function persist(){try{localStorage.setItem('okanagan3',JSON.stringify(saved));$('msg').textContent='Saved on this device.'}catch{alert('Storage unavailable. Export JSON before closing.')}}
const service=e=>e.startsWith('Divine')?'d':e.startsWith('Vespers')?'v':e.startsWith('Un-nailing')?'s':'c'
const link=(url,label)=>url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a> ':''
const options=(id,ar)=>ar.forEach(([v,t])=>$(id).add(new Option(t,v)))


function choose(i){
 let e=events[i];if(!e)return
 $('date').value=e.date;calendarCursor=dt(e.date);$('office').value=service(e.service);$('place').value=e.place;render()
}
function calendar(t){
 const selected = $('date').value;
 let d=new Date(t),m=d.getUTCMonth(),y=d.getUTCFullYear(),first=Date.UTC(y,m,1)
 $('month').textContent=d.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})
 let html='SMTWTFS'.split('').map(x=>'<b>'+x+'</b>').join('')+'<i></i>'.repeat(new Date(first).getUTCDay())
 for(let j=first;j<Date.UTC(y,m+1,1);j+=day)html+='<button data-day="'+iso(j)+'" class="'+(iso(j)===selected?'selected ':'')+(D[iso(j)]?.district.length?'dot':'')+'">'+new Date(j).getUTCDate()+'</button>'
 $('cal').innerHTML=html
}
let calendarCursor = dt($('date').value);
const noteStyle=document.head.appendChild(document.createElement('style'))
function build(m,o,place){
 const appointment = appointmentFor(m, o);
 const tone = Number(D[m.k]?.tone_printed ?? m.tone) || 0;
 const hymns = hymnSettings(m,o,place,tone,appointment);
 const v = o === 'v' || o === 's';
 const notes = [appointment.caveat, 'Public preview. English Scripture uses the World English Bible for study. See Sources for Ukrainian editions. Order and complete texts require local review.'].filter(Boolean);
 if (v) notes.push('Vespers lessons only where mapped. Consult the service books for the remaining text.');
 if (!appointment.refs.length) notes.push('No readings mapped for this office.');
 const readings=appointment.refs.map((reference,index)=>{
  const type=v||o==='c'?'r':/^(Luke|Mark|Matthew|John) /.test(reference)?'g':index===0?'e':'r';
  const body=saved.passages[reference]||'';
  return [type,ua(reference)+(body?'\n'+body:''),
   reference+(W[reference]?'\n'+W[reference]:'')];
 });
 const opening=hymnSheetRows(hymns,tone,()=>null,o);
 const rows=v?[...readings,...opening]:[...opening,...readings];
 return { r:rows, refs:appointment.refs, notes, src:[], T:tone, v, appointment, hymns };
}

function sources(m,b){
 let x=D[m.k],id=m.m.replace('-',''),mbook=S.find(s=>s.file===x?.menaion?.file)
 let book=(i,p=1)=>'<span>'+esc(S[i].file)+' · p. '+p+' </span>'
 let keys=[b.T?'t'+b.T:'','p'+m.n,...(['1212','1219','0704','1017'].includes(id)&&!x?[]:[id]),...b.refs.map(s=>s.split(/ (?=\d+:)/)[0]),'Apostol','Appendix']
 const ap=b.appointment;
 const compare=m.k==='2027-08-15'
  ? '<p><b>Comparison only</b><br>'+link('https://www.oca.org/files/PDF/Music/Rubrics/2021-0815-order-services.pdf','OCA · Sunday Dormition rubrics (2021)')+'</p>'
  : '';
 const refList=b.refs.length ? '<ol>'+b.refs.map(ref=>'<li>'+esc(ref)+'</li>').join('')+'</ol>' : '<p>Office lessons pending review.</p>';
 const sourceNote='<p><b>'+esc(ap.authority)+'</b></p>'+refList+(ap.book!==undefined?book(ap.book,ap.page):'');
 $('links').innerHTML=hymnNotes(b.hymns)+sourceNote+compare+'<p><b>Kyiv · Православна Церква України</b><br>'+link('https://parafia.org.ua/pro-nas/','St Michael, Pyrohiv')+link('https://parafia.org.ua/biblioteka/','Library')+'<br>Some editions predate autocephaly. Compare the text, then paste it into Edit this service.</p>'+[...new Set(keys)].map(q=>link(U[q],q[0]==='t'?'Глас '+b.T:q[0]==='p'?'Triodion / Pentecostarion':q===id?'Festal Menaion':q)).join('')+'<p><b>Local sources</b><br>'+esc(b.src.join(' · '))+'<br>'+(x?'Wall calendar · '+esc(x.date):'Calculated')+'<br>'+(!b.v&&x?.v2_pairs.length?'Calculated pairs · '+esc(x.v2_pairs.map(p=>p.join(' / ')).join(' · ')):'')+'</p>'+(mbook?book(mbook.i,x.menaion.pdf_pages[0]):'')+('')+(m.n>=-70&&m.n<0?book(41)+book(44):m.n>=0&&m.n<=56?book(20):'')+''+'<p>'+link('https://pastyr.ca/wp-content/uploads/2021/12/2022_e-Typikon_UOCC_pastyr.ca_.pdf','Pastyr · 2022 Typikon (historical)')+(b.T?['UA','EN'].map(z=>link('https://pastyr.ca/wp-content/uploads/2019/03/Tone-'+b.T+'-'+z+'-Octoechos-pastyr.ca_.pdf','Music '+z)).join(''):'')+'</p><small>English Scripture · World English Bible, public domain, study text. Local drafts and OCR require comparison with the original. UOCC instructions and the annual Typikon take priority. Wall-calendar references and calculated candidates are shown for comparison where they differ.</small>'
}
function mark(z){return esc(z).replace(/^(\([^)]*\)|Reader:|Читець:|Faithful:|Вірні:|Deacon:|Verse:|Прокимен:|Prokeimen:|\[.*?\])/gm,'<strong>$1</strong>').replace(/<\/strong> (Reader:|Читець:)/g,'</strong> <strong>$1</strong>')}
function render(){
 let date=$('date').value,o=$('office').value,place=$('place').value,lang=$('lang').value,mode=$('mode').value
 if(!date||!validDate(date))return
 let k=iso(dt(date)+(o==='v'?day:0)),m=model=calc(k),b=build(m,o,place),e=events.findIndex(x=>x.date===date&&x.place===place&&service(x.service)===o)
 calendar(calendarCursor)
 key=[date,o,place].join('|');rows=saved.drafts[key]||b.r
 let pick=(u,en)=>lang==='both'?[u,en]:[lang==='en'?en:u],pair=(u,en)=>pick(u,en).join(' · ')
 let title=pair(m.u,m.en),name=b.v?pair('Вечірня','Vespers'):o==='c'?pair('Читання','Calendar'):pair('Божественна літургія','Divine Liturgy')
 let missing=rows.filter(([t,u,en])=>pick(u,en).some(z=>!z||z.includes('[Звірити')||z.includes('[Check'))).length
 $('notice').innerHTML='<b>'+esc(e<0?'Independent date selection':place+' · '+events[e].service)+'</b>　'+(saved.drafts[key]?'Edited · ':'')+'Review draft'+(missing?' · '+missing+' incomplete blocks':'')+'<br>'+esc(b.appointment.authority)+'<br>'+esc([b.hymns?.title,b.hymns?.review,...b.notes].filter(Boolean).join(' '))+(b.src.some(s=>s.startsWith('Ukrainian working'))?' Ukrainian Scripture is a working translation.':'')+(b.src.some(s=>s.startsWith('Imported'))?' Imported Ukrainian text · verify against original.':'')
 sources(m,b)
 document.body.classList.toggle('insert',mode==='insert')
 noteStyle.textContent=mode==='insert'?'@page{size:letter;margin:45.7mm 45.45mm}':$('format').value==='a4'?'@page{size:A4}':''
 $('paper').style.setProperty('--pt',$('size').value+'pt')
 let h='<header><small>☦︎　'+esc(place.toUpperCase())+'　·　'+esc(name)+'</small><h1>'+esc(title)+'</h1>'+esc(pair(fmt(m.t,'uk-UA'),fmt(m.t)))+(b.T?'<br>'+pair('Глас '+b.T,'Tone '+b.T):'')+(o==='v'?'<br>'+esc(pair('Увечері '+fmt(dt(date),'uk-UA'),'Evening of '+fmt(dt(date)))):'')+'<small>'+pair('ПРОЄКТ · ЗВІРИТИ','DRAFT · VERIFY')+'</small></header>'
 let shown=0,allowed={reader:'pea',choir:'hpacv',bible:'egr',insert:'peax',all:'hpaegrcv'}[mode]
 function row(u,en){let z=pick(u,en);shown++;return '<div class="row '+(lang==='both'?'':'one ')+(z.some(x=>x.length>480)?'long':'')+'">'+z.map(x=>'<div>'+mark(x||'[…]')+'</div>').join('')+'</div>'}
 if(mode==='hand')b.refs.forEach(s=>h+=row(ua(s),s))
 else for(let [t,u,en] of rows)if(allowed.includes(t))h+=row(u,en)
 if((mode==='all'||mode==='choir')&&b.hymns&&!saved.drafts[key]) {
  h+='<small>'+esc(pair('Рубрики · звірити з уставом на дату','Hymn order · review the dated rubric'))+'</small>';
 }
 if(!shown)h+=pair('Перевірте джерело.','No text mapped for this section. Check sources.')
 if(mode!=='hand'&&rows.some(([t,u,en])=>allowed?.includes(t)&&en.includes('\n')&&['e','g','r'].includes(t)&&W[en.split('\n')[0]]))h+='<small>'+pair('Звірити переклад','Scripture · WEB study edition')+'</small>'
 $('paper').innerHTML=h+'<div class="document-mark">&lt;☦︎/&gt;　Orthodox Vernon</div>'
}
function field([t,u,en]=['h','','']){
 let d=document.createElement('div');d.className='field'
 let sel=document.createElement('select');for(let [k,v] of Object.entries(types))sel.add(new Option(v,k));sel.value=t;d.append(sel)
 for(let x of [u,en]){let a=document.createElement('textarea');a.rows=Math.min(10,2+Math.floor(x.length/45));a.value=x;d.append(a)}
 $('fields').append(d)
}
function edit(){ $('fields').replaceChildren();rows.forEach(field);$('editor').showModal();$('editor').scrollTop=0 }
$('edit').onclick=edit;$('add').onclick=()=>{field();$('editor').scrollTop=999999}
$('apply').onclick=()=>{
 let rr=Array.from($('fields').children,d=>Array.from(d.children,c=>c.value)).filter(([,u,e])=>u||e)
 if(!rr.length)return
 saved.drafts[key]=rr;persist();$('editor').close();render()
}
$('reset').onclick=()=>{if(confirm('Remove edits for this service?')){delete saved.drafts[key];persist();$('editor').close();render()}}
$('closeEd').onclick=()=>$('editor').close()
$('save').onclick=()=>{let a=document.createElement('a');a.download='Okanagan-drafts.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(saved)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('load').onchange=async()=>{
 try{
 let {drafts={},passages={}}=JSON.parse(await $('load').files[0].text())
 for(let [k,r] of Object.entries(drafts))if(!/^20\d\d-\d\d-\d\d\|[dvsc]\|(Vernon|Kelowna|Kamloops)$/.test(k)||!Array.isArray(r)||!r.every(a=>Array.isArray(a)&&a.length===3&&Object.hasOwn(types,a[0])&&a.every(z=>typeof z==='string')))throw Error()
 if(!Object.entries(passages).every(([k,v])=>typeof v==='string'&&k.includes(':')))throw Error()
 if(!confirm('Merge '+Object.keys(drafts).length+' drafts and '+Object.keys(passages).length+' passages? Matching entries will be replaced.'))return
 saved={drafts:{...saved.drafts,...drafts},passages:{...saved.passages,...passages}};persist();render()
 }catch{alert('Check the JSON file.')}
}

function validDate(date) {
 return /^20\d{2}-\d{2}-\d{2}$/.test(date) &&
  date >= '2026-01-01' && date <= '2030-12-31' &&
  Number.isFinite(dt(date)) && iso(dt(date)) === date;
}
function go(date) {
 if (!validDate(date)) return;
 $('date').value = date;
 calendarCursor = dt(date);
 render();
}
$('cal').onclick = event => {
 const date = event.target.dataset.day;
 if (date) go(date);
};
for (const [id, direction] of [['prev', -1], ['next', 1]]) {
 $(id).onclick = () => {
  const month = new Date(calendarCursor);
  const next = Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + direction, 1);
  if (!validDate(iso(next))) return;
  calendarCursor = next;
  calendar(next);
 };
}
$('date').onchange = () => go($('date').value);
for (const id of ['place','office','lang','mode','size','format','dedication','hymnOrder']) $(id).onchange = render;
$('print').onclick = () => window.print();
render();

