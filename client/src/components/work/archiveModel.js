// Public archive: no synthetic records or inferred personal contributions.
export const categories = [
  { value: 'all', label: 'All' },
  { value: 'projects', label: 'Projects & Case Studies' },
  { value: 'experience', label: 'Experience' },
  { value: 'communities', label: 'Communities' },
];
export const facets = [
  { key: 'skill', label: 'Skills & capabilities' },
  { key: 'tech', label: 'Technologies' },
  { key: 'aspect', label: 'Key aspects' },
];
export const sorts = [
  ['order', 'Portfolio order'], ['newest', 'Most recent'], ['oldest', 'Oldest'],
  ['featured', 'Featured first'], ['az', 'Title A–Z'], ['za', 'Title Z–A'],
];
const strings = value => Array.isArray(value) ? value.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim()) : [];
const unique = values => [...new Map(values.map(v => [v.toLocaleLowerCase(), v])).values()];
const values = (obj, keys) => keys.flatMap(k => strings(obj?.[k]));
export function categoryOf(value) {
  if (['project', 'case-study', 'projects', 'case-studies'].includes(value)) return 'projects';
  if (['leadership', 'community', 'communities'].includes(value)) return 'communities';
  return value === 'experience' ? 'experience' : 'all';
}
const lensNames = { engineering: 'Engineering', product: 'Product', 'ux-ui': 'Design', ux: 'Design' };
export function archiveRecord(project) {
  const f = project.filterFacets || {};
  const title = project.title || 'Untitled entry';
  const category = categoryOf(project.displayType);
  return {
    project, id: String(project.id), title, category,
    type: ({project:'Project','case-study':'Case study',experience:'Experience',leadership:'Community',community:'Community'})[project.displayType] || project.type || 'Work',
    skill: unique(strings(project.skills)),
    tech: unique([...strings(project.tools), ...values(f.engineering, ['languagesFrameworks','languagesAndFrameworks','frameworks','languageFrameworks'])]),
    aspect: unique([...strings(project.searchableTags), ...strings(project.cardTags), ...strings(project.thinkingLenses), ...strings(project.roleLens).map(x => lensNames[x]).filter(Boolean), ...values(f.product,['practice','practices','productPractice','productPractices','context','contexts','userBusinessContext','userOrBusinessContext','businessContext']), ...values(f.ux || f['ux-ui'],['method','methods','uxMethod','uxMethods','interaction','interactions','designInteraction','designOrInteraction']), ...values(f.engineering,['systemsInfrastructure','systemsAndInfrastructure','infrastructure','systems'])]),
  };
}
export function readArchive(params) {
  const selections = Object.fromEntries(facets.map(({key}) => [key,unique(params.getAll(key).filter(v=>v.trim()).map(v=>v.trim()))]));
  const legacyLens = lensNames[params.get('lens')];
  if (legacyLens) selections.aspect = unique([...selections.aspect, legacyLens]);
  return {category:categoryOf(params.get('category')), view:params.get('view') === 'index' ? 'index' : 'collection', sort:sorts.some(([k])=>k===params.get('sort')) ? params.get('sort') : 'order', selections};
}
export function archiveParams(state) {
  const p = new URLSearchParams();
  p.set('category',state.category);
  if (state.view !== 'collection') p.set('view',state.view);
  if (state.sort !== 'order') p.set('sort',state.sort);
  facets.forEach(({key}) => state.selections[key].forEach(v=>p.append(key,v)));
  return p;
}
const has = (record,key,value) => record[key].some(x => x.toLocaleLowerCase() === value.toLocaleLowerCase());
export function matches(record,state,ignore) {
  return (state.category==='all'||record.category===state.category) && facets.every(({key})=>key===ignore||!state.selections[key].length||state.selections[key].some(v=>has(record,key,v)));
}
export function optionsFor(records,state,key) {
  const pool = records.filter(r=>matches(r,state,key));
  return unique([...pool.flatMap(r=>r[key]), ...state.selections[key]]).sort((a,b)=>a.localeCompare(b)).map(value=>({value,count:pool.filter(r=>has(r,key,value)).length,selected:state.selections[key].some(v=>v.toLocaleLowerCase()===value.toLocaleLowerCase())}));
}
const order = r => Number.isFinite(Number(r.project.order)) && r.project.order != null ? Number(r.project.order) : 999999;
const date = r => Date.parse(r.project.sortDate || r.project.date || '') || 0;
const featured = r => Number(Boolean(r.project.featured ?? r.project.isFeatured));
export function sortRecords(records,sort) {
  return [...records].sort((a,b)=> {
    if (sort==='az'||sort==='za') return (sort==='az'?1:-1)*a.title.localeCompare(b.title);
    if (sort==='newest'||sort==='oldest') return (sort==='newest'?-1:1)*(date(a)-date(b))||order(a)-order(b);
    if (sort==='featured') return featured(b)-featured(a)||order(a)-order(b);
    return order(a)-order(b)||date(b)-date(a)||a.title.localeCompare(b.title);
  });
}
