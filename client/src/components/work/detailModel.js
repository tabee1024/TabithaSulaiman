// Published content only. Never infer a personal contribution or measured outcome.
export const text = v => typeof v === 'string' ? v.trim() : '';
export const list = v => Array.isArray(v) ? [...new Set(v.map(text).filter(Boolean))] : [];
const first = (...v) => v.map(text).find(Boolean) || '';
const combine = (...v) => [...new Set(v.flatMap(x => Array.isArray(x) ? list(x) : [text(x)].filter(Boolean)))];
export function detailLenses(p) {
  const c = p.caseStudy || {}, e = p.lensEvidence || {}, eng = e.engineering || {}, prod = e.product || {}, ux = e.ux || e['ux-ui'] || {};
  const overview = {id:'overview', label:'Overview', challenge:first(p.problem,c.userNeed,c.context), approach:combine(first(p.solution,p.summary),c.constraints), outcome:first(p.impact,p.cardOutcome), notes:combine(p.proofPoints,c.tradeoffs,c.nextSteps)};
  const lenses = [
    {id:'engineering',label:'Engineering',challenge:text(p.problem),approach:combine(eng.architecture,eng.implementation,eng.safeguards,c.engineeringDecisions),outcome:text(eng.outcome),notes:combine(eng.tradeoff)},
    {id:'product',label:'Product',challenge:first(prod.userProblem,c.userNeed),approach:combine(prod.audience,prod.approach,prod.decisions,c.productDecisions),outcome:text(prod.outcome),notes:[]},
    {id:'design',label:'Design',challenge:text(ux.userProblem),approach:combine(ux.approach,ux.flow,ux.decisions,c.designDecisions),outcome:text(ux.outcome),notes:[]},
  ];
  // An empty default lens object does not establish actual work. A general
  // problem alone is also insufficient evidence to expose an engineering lens.
  return [overview,...lenses.filter(l=>l.approach.length||l.outcome||l.notes.length||(l.id==='product'&&text(prod.userProblem))||(l.id==='design'&&text(ux.userProblem)))];
}
export function detailStats(p) {
  return (Array.isArray(p.impactStats)?p.impactStats:[]).filter(s=>text(s?.label)&&text(s?.value)).map(s=>({label:text(s.label),value:text(s.value)}));
}
export function safeMedia(src) {
  if (typeof src!=='string'||/[\\\x00-\x20]/.test(src)) return false;
  if (src.startsWith('/')&&!src.startsWith('//')) return true;
  try {const u=new URL(src);return u.protocol==='https:'||(u.protocol==='http:'&&u.hostname==='localhost');} catch{return false;}
}
export const detailMedia = p => (Array.isArray(p.media)?p.media:[]).filter(m=>['image','video'].includes(m?.type)&&safeMedia(m.src));
export function safeExternal(src) {try{const u=new URL(src);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}}
