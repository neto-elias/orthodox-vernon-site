'use strict'
const types={h:'Hymn',p:'Prokeimen',a:'Alleluia',e:'Epistle',g:'Gospel',r:'Reading',c:'Communion',v:'Vespers'}
let saved={drafts:{},passages:{}},key,rows,model
try{saved=JSON.parse(localStorage.getItem('okanagan3'))||saved}catch{}
function persist(){try{localStorage.setItem('okanagan3',JSON.stringify(saved));$('msg').textContent='Saved on this device.'}catch{alert('Storage unavailable. Export JSON before closing.')}}
const service=e=>e.startsWith('Divine')?'d':e.startsWith('Vespers')?'v':e.startsWith('Un-nailing')?'s':'c'
const link=(url,label)=>url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a> ':''
const options=(id,ar)=>ar.forEach(([v,t])=>$(id).add(new Option(t,v)))


function calendar(t){
 const selected = $('date').value;
 let d=new Date(t),m=d.getUTCMonth(),y=d.getUTCFullYear(),first=Date.UTC(y,m,1)
 $('month').textContent=d.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})
 let html='SMTWTFS'.split('').map(x=>'<b>'+x+'</b>').join('')+'<i></i>'.repeat(new Date(first).getUTCDay())
 for(let j=first;j<Date.UTC(y,m+1,1);j+=day)html+='<button data-day="'+iso(j)+'" class="'+(iso(j)===selected?'selected ':'')+(D[iso(j)]?.district.length?'dot':'')+'">'+new Date(j).getUTCDate()+'</button>'
 $('cal').innerHTML=html
}
let calendarCursor;
const noteStyle=document.head.appendChild(document.createElement('style'))
function build(m,o){
 const appointment = appointmentFor(m, o);
 const tone = Number(D[m.k]?.tone_printed ?? m.tone) || 0;
 const hymns = hymnSettings(m,o,tone,appointment);
 const v = o === 'v' || o === 's';
 const notes = [appointment.caveat, 'Public preview. English Scripture uses the World English Bible for study. See Sources for Ukrainian editions. Order and complete texts require local review.'].filter(Boolean);
 if (v) notes.push('Vespers lessons only where mapped. Consult the service books for the remaining text.');
 if (!appointment.refs.length) notes.push('No readings mapped for this office.');
 const readings=appointment.refs.map((reference,index)=>{
  const type=v||o==='c'?'r':/^(Luke|Mark|Matthew|John) /.test(reference)?'g':index===0?'e':'r';
  const body=saved.passages[reference]||KYIV_PASSAGES[reference]||'';
  return [type,ua(reference)+(body?'\n'+body:''),
   reference+(W[reference]?'\n'+W[reference]:'')];
 });
 const opening=hymnSheetRows(hymns,tone,(kind,part)=>choirText(kind,part,tone),o);
 const rows=v?[...readings,...opening]:[...opening,...readings];
 return { r:rows, refs:appointment.refs, notes, src:[], T:tone, v, appointment, hymns };
}

function sources(m,b){
 let x=D[m.k],id=m.m.replace('-',''),mbook=S.find(s=>s.file===x?.menaion?.file)
 let book=(i,p=1)=>'<span>'+esc(S[i].file)+' · p. '+p+' </span>'
 const patronRefs={dormition:'0815',apostles:'0629',allsaints:'p56'};
 const patron=patronRefs[$('dedication').value];
 let keys=[b.T?'t'+b.T:'','p'+m.n,...(['1212','1219','0704','1017'].includes(id)&&!x?[]:[id]),patron,...b.refs.map(s=>s.split(/ (?=\d+:)/)[0]),'Apostol','Appendix']
 const ap=b.appointment;
 const compare=m.k==='2027-08-15'
  ? '<p><b>Comparison only</b><br>'+link('https://www.oca.org/files/PDF/Music/Rubrics/2021-0815-order-services.pdf','OCA · Sunday Dormition rubrics (2021)')+'</p>'
  : '';
 const refList=b.refs.length ? '<ol>'+b.refs.map(ref=>'<li>'+esc(ref)+'</li>').join('')+'</ol>' : '<p>Office lessons pending review.</p>';
 const reviewNotes=b.notes.map(note=>'<li>'+esc(note)+'</li>').join('');
 const ukrainianBooks=[...new Set(b.refs.filter(ref=>KYIV_PASSAGES[ref]).map(ref=>ref.split(/ (?=\d+:)/)[0]))];
 const ukrainianCredit=ukrainianBooks.length?'<p><b>Ukrainian Scripture</b><br>'+link('https://parafia.org.ua/biblioteka/svyate-pysmo/bibliya-upts-kp/','Bible translated by Patriarch Filaret (Kyiv, 2004)')+' · '+ukrainianBooks.map(name=>link(KYIV_BOOKS[name],name)).join('')+'</p>':'';
 const sourceNote=(reviewNotes?'<ul>'+reviewNotes+'</ul>':'')+'<p><b>'+esc(ap.authority)+'</b></p>'+refList+(ap.book!==undefined?book(ap.book,ap.page):'');
 $('links').innerHTML=hymnNotes(b.hymns)+choirTextCredits(b)+sourceNote+ukrainianCredit+compare+'<p><b>Kyiv · Православна Церква України</b><br>'+link('https://parafia.org.ua/pro-nas/','St Michael, Pyrohiv')+link('https://parafia.org.ua/biblioteka/','Library')+'<br>Some editions predate autocephaly. Compare the text, then paste it into Edit this service.</p>'+[...new Set(keys.filter(Boolean))].map(q=>link(U[q],q[0]==='t'?'Глас '+b.T:q[0]==='p'?'Triodion / Pentecostarion':q===id||q===patron?'Patronal hymn source':q)).join('')+'<p><b>Local sources</b><br>'+esc(b.src.join(' · '))+'<br>'+(x?'Wall calendar · '+esc(x.date):'Calculated')+'<br>'+(!b.v&&x?.v2_pairs.length?'Calculated pairs · '+esc(x.v2_pairs.map(p=>p.join(' / ')).join(' · ')):'')+'</p>'+(mbook?book(mbook.i,x.menaion.pdf_pages[0]):'')+('')+(m.n>=-70&&m.n<0?book(41)+book(44):m.n>=0&&m.n<=56?book(20):'')+''+'<p>'+link('https://pastyr.ca/wp-content/uploads/2021/12/2022_e-Typikon_UOCC_pastyr.ca_.pdf','Pastyr · 2022 Typikon (historical)')+(b.T?['UA','EN'].map(z=>link('https://pastyr.ca/wp-content/uploads/2019/03/Tone-'+b.T+'-'+z+'-Octoechos-pastyr.ca_.pdf','Music '+z)).join(''):'')+'</p><small>English Scripture · World English Bible, public domain, study text. Local drafts and OCR require comparison with the original. UOCC instructions and the annual Typikon take priority. Wall-calendar references and calculated candidates are shown for comparison where they differ.</small>'
}
function mark(z){return esc(z).replace(/^(\([^)]*\)|Reader:|Читець:|Faithful:|Вірні:|Deacon:|Verse:|Прокимен:|Prokeimen:|\[.*?\])/gm,'<strong>$1</strong>').replace(/<\/strong> (Reader:|Читець:)/g,'</strong> <strong>$1</strong>')}
function render(){
 const date=$('date').value, office=$('office').value, language=$('lang').value, view=$('mode').value;
 if(!validDate(date)) return;
 model=calc(iso(dt(date)+(office==='v'?day:0)));
 const sheet=build(model,office);
 calendar(calendarCursor);
 const dedication=$('dedication').value;
 key=[date,office,dedication].join('|');
 const earlier={dormition:'Vernon',apostles:'Kelowna',allsaints:'Kamloops'}[dedication];
 const legacyKey=earlier?[date,office,earlier].join('|'):null;
 if(legacyKey&&Object.hasOwn(saved.drafts,legacyKey)&&!Object.hasOwn(saved.drafts,key)){
  saved.drafts[key]=saved.drafts[legacyKey];
 }
 rows=saved.drafts[key]||sheet.r;
 sources(model,sheet);
 document.body.classList.toggle('insert',view==='insert');
 noteStyle.textContent=view==='insert'?'@page{size:letter;margin:45.7mm 45.45mm}':$('format').value==='a4'?'@page{size:A4}':'';
 const paper=$('paper');
 paper.style.setProperty('--pt',$('size').value+'pt');
 const bilingual=language==='both';
 function pair(uk,en){return language==='uk'?uk:language==='en'?en:uk+' · '+en;}
 const [ukOffice,enOffice]=sheet.v?['Вечірня','Vespers']:office==='c'?['Читання','Readings']:['Божественна літургія','Divine Liturgy'];
 const [ukTitle,enTitle]=[model.u,model.en];
 $('day-date').textContent=fmt(dt(date),'en-GB');
 $('day-en').textContent=enTitle;
 $('day-uk').textContent=ukTitle;
 $('day-tone').textContent=sheet.T?'Tone '+sheet.T+' · Глас '+sheet.T:'';
 const heading=language==='en'?esc(enTitle):language==='uk'?esc(ukTitle):
  '<span lang="en">'+esc(enTitle)+'</span><span class="secondary-title" lang="uk">'+esc(ukTitle)+'</span>';
 const dateText=fmt(sheet.v&&office==='v'?dt(date):model.t,language==='uk'?'uk-UA':'en-GB');
 const profile=view==='choir'?pair('Хор','Choir'):view==='reader'||view==='insert'?pair('Читець','Reader'):'';
 const eligible={reader:'pea',choir:'hpacv',bible:'egr',insert:'peax',all:'hpaegrcv'}[view];
 const visible=view==='hand'?sheet.refs.map(ref=>['r',ua(ref),ref]):
  rows.filter(([type])=>eligible.includes(type));
 const rowHtml=visible.map(([,uk,en])=>{
  const cells=(bilingual?[[uk,'uk'],[en,'en']]:language==='uk'?[[uk,'uk']]:[[en,'en']]);
  const long=cells.some(([value])=>value.length>480);
  return '<div class="row'+(bilingual?'':' one')+(long?' long':'')+'">'+cells.map(([value,lang])=>
   '<div lang="'+lang+'">'+mark(value||'—')+'</div>').join('')+'</div>';
 }).join('');
 const header='<header class="sheet-header"><div class="sheet-office">'+esc(pair(ukOffice,enOffice))+
  (profile?' · '+esc(profile):'')+'</div><h2>'+heading+'</h2><div class="sheet-date">'+esc(dateText)+
  (sheet.T?' · '+esc(pair('Глас '+sheet.T,'Tone '+sheet.T)):'')+'</div></header>';
 paper.innerHTML=header+(bilingual&&visible.length?'<div class="language-head"><span>Українська</span><span>English</span></div>':'')+
  (rowHtml||'<p class="empty-sheet">'+esc(sheet.refs.length
   ? pair('Для цього розділу немає текстів.','No texts for this sheet.')
   : pair('Читання для цієї дати й служби ще не додано.','Readings for this date and service haven’t been added.'))+'</p>')+
  '<footer class="document-mark"><span aria-hidden="true">&lt;☦︎/&gt;</span> Orthodox Vernon</footer>';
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
 for(let [k,r] of Object.entries(drafts))if(!/^20\d\d-\d\d-\d\d\|[dvsc]\|(Vernon|Kelowna|Kamloops|general|dormition|apostles|allsaints|lord|theotokos|saint)$/.test(k)||!Array.isArray(r)||!r.every(a=>Array.isArray(a)&&a.length===3&&Object.hasOwn(types,a[0])&&a.every(z=>typeof z==='string')))throw Error()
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
for (const id of ['office','lang','mode','size','format','dedication','hymnOrder']) $(id).onchange = render;
$('print').onclick = () => window.print();
const today = new Date();
const localDate = iso(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
const dateInput = $('date');
$('today').onclick=()=>go(todayInRange);
function renderTone() {
 const tone = $('tone-select').value;
 const entry = choirTexts.resurrection[tone];
 const score = 'https://pastyr.ca/wp-content/uploads/2019/03/Tone-'+tone;
 $('tone-en').href=score+'-EN-Octoechos-pastyr.ca_.pdf';
 $('tone-uk').href=score+'-UA-Octoechos-pastyr.ca_.pdf';
 const labels = [['Тропар','Troparion'],['Кондак','Kontakion']];
 $('tone-texts').innerHTML=entry.texts.map(([uk,en],i)=>
  '<div class="tone-entry"><div lang="uk"><h3>'+labels[i][0]+'</h3><p>'+esc(uk)+'</p></div>'+
  '<div lang="en"><h3>'+labels[i][1]+'</h3><p>'+esc(en)+'</p></div></div>'
 ).join('')+'<p class="tone-credit">'+esc(entry.source.replaceAll('_',' '))+'</p>';
}
$('tone-select').onchange=renderTone;
document.querySelector('a[href="#tones"]').onclick=()=>{$('tones').open=true;};
document.querySelector('a[href="#research"]').onclick=()=>{$('research').open=true;};
renderTone();
const todayInRange = localDate < dateInput.min ? dateInput.min : localDate > dateInput.max ? dateInput.max : localDate;
go(todayInRange);
