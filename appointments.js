// These checkpoints are transcribed from the supplied Festal Menaion.
// They are provisional until checked against the annual UOCC rubrics.
const festalAppointments = {
 '12-25': {
  d: {
   refs: ['Galatians 4:4-7', 'Matthew 2:1-12'],
   book: 33, page: 543,
   caveat: 'The Nativity propers are mapped. Check the appointed form of the Liturgy in the annual Typikon.'
  },
  v: {
   refs: ['Genesis 1:1-13', 'Numbers 24:2-3,5-9,17-18', 'Micah 4:6-7,5:2-4', 'Isaiah 11:1-10',
    'Baruch 3:35-4:4', 'Daniel 2:31-36,44-45', 'Isaiah 9:6-7', 'Isaiah 7:10-16,8:1-4,9-10'],
   book: 33, page: 519,
   caveat: 'Nativity Eve. Consult the Menaion for the order, the interleaved hymns and the day-specific relationship to the Liturgy. Verse numbering varies by edition.'
  }
 },
 '08-15': {
  d: {
   refs: ['Philippians 2:5-11', 'Luke 10:38-42,11:27-28'],
   book: 19, page: 291,
   caveat: 'Festal pair only. When the Dormition falls on Sunday, confirm whether and where to add the Sunday pair in the annual UOCC Typikon.'
  },
  v: {
   refs: ['Genesis 28:10-17', 'Ezekiel 43:27-44:4', 'Proverbs 9:1-11'],
   book: 19, page: 277,
   caveat: 'Great Vespers festal lessons. The allocation of Sunday and festal stichera requires confirmation in the annual UOCC Typikon.'
  }
 }
};
function appointmentFor(model, office) {
 const annualUocc = annualUoccAppointments[model.k]?.[office];
 if (annualUocc) return { ...annualUocc, authority: 'Annual UOCC rubric' };
 const proper = festalAppointments[model.m]?.[office];
 if (proper) return { ...proper, authority: 'Festal Menaion · provisional office mapping' };
 const entry = D[model.k];
 if (office === 's') return { refs: [], authority: 'Same-day Vespers · lessons pending review' };
 if (office === 'v') {
  return { refs: model.v, authority: 'Calculated office references · check the books' };
 }
 if (entry) return { refs: entry.references, authority: '2027 wall calendar · reference list' };
 return { refs: model.refs.flat(), authority: 'Calculated cycle · unconfirmed' };
}
// Add only dated, reviewed instructions with a named source and page.
const annualUoccAppointments = {};
