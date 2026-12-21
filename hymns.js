// Opening hymns of Liturgy and dismissal hymns of standalone Vespers.
// Year-specific UOCC appointments take priority over these general orders.
const hymnSources = {
 typikon: 'https://pastyr.ca/wp-content/uploads/2021/12/2022_e-Typikon_UOCC_pastyr.ca_.pdf',
 ocu: 'https://www.pomisna.info/wp-content/uploads/2026/02/bogosluzhbovi-vkazivky-2026.pdf'
};
const hymnTitles = {
 resurrection: ['воскресний', 'of the Resurrection'],
 temple: ['храму', 'of the temple'],
 saint: ['святого дня', 'of the saint of the day'],
 feast: ['свята', 'of the feast'],
 day: ['дня седмиці', 'of the weekday'],
 cross: ['Чесного Хреста', 'of the Precious Cross'],
 departed: ['Зі святими упокой', 'With the Saints Give Rest'],
 protection: ['Заступнице християн', 'O Protection of Christians'],
 saturday: ['Тобі, Господи, Творцеві всього', 'To You, O Lord, Creator of All Things'],
 theotokion: ['богородичний на глас попереднього тропаря', 'Theotokion in the tone of the preceding troparion']
};
const hymnCues = {
 glory: ['Слава', 'Glory'],
 now: ['І нині', 'Both now'],
 both: ['Слава, і нині', 'Glory, both now']
};
const templeClasses = { general:'lord', dormition:'theotokos', apostles:'saint', allsaints:'saint' };
const hymnTwelveLord = new Set(['01-06', '08-06', '09-14', '12-25']);
const hymnTwelveTheotokos = new Set(['02-02', '03-25', '08-15', '09-08', '11-21']);
// Historical editions alone do not establish every current date's feast rank.
const hymnReviewDates = new Set(['01-01','01-05','01-07','02-01','06-24','06-29','07-11','07-15','08-01','08-05','08-29','09-01','10-01','11-08','11-30','12-06','12-24','12-26']);

function entranceHymns({ model, office, dedication, usage, tone, annual }) {
 const { m, n, sun, a, f } = model;
 const temple = templeClasses[dedication] || dedication;
 const order = [];
 const plan = (title, page, review, ukPage = 1) => ({ title, page, review, ukPage, order });
 const tropar = part => order.push({ kind: 'tropar', part });
 const kondak = (part, cue) => order.push({ kind: 'kondak', part, cue });
 const specialSeason = n >= -70 && n <= 56;

 if (office === 'c') return null;
 if (annual) {
  if (annual.hymns) return annual.hymns;
  return plan('Annual UOCC appointment takes priority', 200, 'Check the annual office rubric for this date.');
 }
 if (office === 's') return null;
 if (office === 'v') {
  if (usage !== 'simpleVespers' || !sun || !tone || f || a || specialSeason) return null;
  tropar('resurrection');
  order.push({ kind: 'tropar', part: 'saint', cue: 'glory' });
  order.push({ kind: 'theotokion', part: 'theotokion', cue: 'now' });
  return plan('Standalone Saturday Vespers · simple service', 207,
   'Appendix II, A-8. Confirm a simple service and the tone of the Menaion troparion. These rows belong at the end of Vespers.');
 }
 if (hymnTwelveLord.has(m)) {
  tropar('feast');
  kondak('feast', 'both');
  return plan('Great Feast of the Lord', sun ? 201 : 204,
   'Confirm the feast’s own service and any dated UOCC instruction.');
 }
 if (m === '08-15') {
  if (sun && tone) tropar('resurrection');
  tropar('feast');
  if (sun && tone) kondak('resurrection', 'glory');
  kondak('feast', sun && tone ? 'now' : 'both');
  return plan('Dormition · Festal order', sun ? 201 : 205,
   sun ? 'The Sunday combination follows UOCC Appendix I. The 2026 Ukrainian entry was a Saturday and supplies festal context only.' :
     'Use the festal pair once, including in a temple dedicated to the Dormition.', 209);
 }
 if (hymnTwelveTheotokos.has(m) || specialSeason || f || a) {
  return plan('Special appointment · check the proper office', 201,
   'Check the feast, Triodion or Pentecostarion and the dated rubric. The ordinary sequence is suspended.');
 }

 if (sun && tone && !(dedication === 'general' && usage === 'fullSunday') && usage !== 'weekdaySimple' && usage !== 'simpleVespers' && (!hymnReviewDates.has(m) || usage !== 'auto')) {
  tropar('resurrection');
  if (temple !== 'lord') tropar('temple');
  if (usage === 'fullSunday') {
   tropar('saint');
   kondak('resurrection');
   if (temple === 'saint') kondak('temple');
   kondak('saint');
   kondak(temple === 'theotokos' ? 'temple' : 'protection');
   return plan('Sunday · unabridged order for an ordinary saint', temple === 'lord' ? 202 : temple === 'theotokos' ? 203 : 204,
    'Appendix I, II. Confirm the saint’s rank and the placement of Glory and Both now in the dated rubric.');
  }
  if (temple === 'lord') kondak('resurrection', 'both');
  else if (temple === 'theotokos') {
   kondak('resurrection', 'glory');
   kondak('temple', 'now');
  } else {
   kondak('resurrection');
   kondak('temple', 'glory');
   kondak('protection', 'now');
  }
  return plan('Sunday · abbreviated parish order', 201,
   'Appendix I, A-2. Use where the pastor follows the abbreviated order and the day has no overriding feast, vigil or festal period.');
 }

 if (!sun && dedication !== 'general' && usage === 'weekdaySimple') {
  const dow = new Date(model.t).getUTCDay();
  const cross = dow === 3 || dow === 5;
  if (dow === 6) {
   if (temple !== 'saint') tropar('temple');
   tropar('day');
   tropar('saint');
   if (temple !== 'saint') kondak('temple');
   kondak('saint');
   kondak('departed', 'glory');
   kondak('saturday', 'now');
  } else if (temple === 'saint') {
   tropar('day'); tropar('temple'); tropar('saint');
   kondak('day'); kondak('temple'); kondak('saint');
   kondak('departed', 'glory'); kondak('protection', 'now');
  } else {
   if (!cross) tropar('temple');
   tropar(cross ? 'cross' : 'day');
   tropar('saint');
   kondak(cross ? 'cross' : 'day');
   kondak('saint');
   kondak('departed', 'glory'); kondak('temple', 'now');
  }
  return plan('Weekday · simple commemoration', temple === 'saint' ? 206 : 205,
   dow === 4 ? 'Thursday has two weekday hymns of each kind. Consult the appointed Apostles and St Nicholas texts.' :
   cross && temple === 'theotokos' ? 'The rubric allows the troparion of the Cross or temple. The Cross is shown here. Confirm locally.' :
     'Check the saint’s rank and any forefeast or afterfeast before use.', 201);
 }
 return plan('Day requires an office-specific rubric', 204,
  'Confirm the rank and festal context before choosing a simple weekday or Sunday order.');
}

function hymnSheetRows(plan, tone, textFor, office) {
 if (!plan?.order.length) return [];
 return plan.order.map(({ kind, part, cue }) => {
  const [uk, en] = hymnTitles[part];
  const [uCue, eCue] = hymnCues[cue] || ['', ''];
  const name = kind === 'theotokion' ? [uk,en] :
   [(kind === 'tropar' ? 'Тропар ' : 'Кондак ') + uk, (kind === 'tropar' ? 'Troparion ' : 'Kontakion ') + en];
  if (part === 'resurrection' && tone) {
   name[0] += ' · глас '+tone;
   name[1] += ' · Tone '+tone;
  }
  const [uText, eText] = textFor(kind, part) || ['', ''];
  const strip = value => value.replace(/^\([^)]*\)\s*/, '');
  return [office === 'v' ? 'v' : 'h',
   '('+(uCue ? uCue+' · ' : '')+name[0]+')\n'+(uText ? strip(uText) : 'Текст відсутній'),
   '('+(eCue ? eCue+' · ' : '')+name[1]+')\n'+(eText ? strip(eText) : 'Text unavailable')];
 });
}

function hymnSettings(model, office, tone, appointment) {
 return entranceHymns({ model, office, tone,
  dedication: $('dedication').value, usage: $('hymnOrder').value,
  annual: appointment.authority === 'Annual UOCC rubric' ? appointment : null });
}
function hymnNotes(plan) {
 if (!plan) return '';
 return '<p><b>'+esc(plan.title)+'</b><br>'+esc(plan.review)+'</p><p>'+
  link(hymnSources.typikon+'#page='+plan.page,'UOCC e-Typikon · 2022')+
  link(hymnSources.ocu+'#page='+plan.ukPage,'ПЦУ · Богослужбові вказівки 2026')+
  '<small> Ukrainian reference edition. Calendar dates and Sunday tones are checked independently.</small></p>';
}

function choirText(kind, part, tone) {
 const idx = kind === 'tropar' ? 0 : 1;
 if (part === 'resurrection') return choirTexts.resurrection[tone]?.texts[idx];
 if (part === 'temple') return choirTexts.temples[$('dedication').value]?.texts[idx];
 if (part === 'protection') return choirTexts.protection.text;
 if (part === 'feast' && model.m === '08-15') return choirTexts.temples.dormition.texts[idx];
 return null;
}
function choirTextCredits(sheet) {
 const parts=sheet.hymns?.order.map(hymn=>hymn.part)||[];
 const data=[];
 if(parts.includes('resurrection')) data.push(choirTexts.resurrection[sheet.T]?.source);
 if(parts.includes('temple')) data.push(choirTexts.temples[$('dedication').value]?.source);
 if(parts.includes('protection')) data.push(choirTexts.protection.source);
 if(parts.includes('feast')&&model.m==='08-15') data.push(choirTexts.temples.dormition.source);
 const lines=[...new Set(data.filter(Boolean))].map(value=>'<li>'+esc(value)+'</li>').join('');
 return lines?'<p><b>Hymn text editions</b></p><ul>'+lines+'</ul>':'';
}
