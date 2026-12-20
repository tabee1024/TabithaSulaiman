export const limits = { name: 80, email: 120, title: 80, company: 100, message: 2000 };
export const verbs = ['design','observe','direct','build','test','research','manage'];
export const topics = ['Engineering','Product','Design','Communities','Other'];
export const reasons = [['Opportunity','about an opportunity'],['Collaboration','to collaborate'],['Project Feedback','to share project feedback'],['Mentorship','for mentorship'],['Networking','to just connect'],['Other','about something else']];
export const emptyLetter = () => ({ name:'',email:'',title:'',company:'',reason:'',verb:'',topics:[],message:'',website:'' });
export const cooldownMs = 30000;
const storageKey = 'ts-contact-success-at';
let lastSuccess = 0;
let inFlight = false;
const clean = value => typeof value === 'string' ? value.trim() : '';
export function contextPrefix(letter) {
  const action = verbs.includes(letter.verb) ? `Product activity: ${letter.verb}` : '';
  const selected = topics.filter(t => letter.topics?.includes(t));
  return [action,selected.length ? `Topics of interest: ${selected.join(', ')}` : ''].filter(Boolean).join('\n');
}
export function messageBudget(letter) { const prefix = contextPrefix(letter); return limits.message - (prefix ? prefix.length + 2 : 0); }
export function buildContactPayload(letter) {
  const payload = Object.fromEntries(['name','email','title','company','reason','message'].map(key => [key,clean(letter[key])]));
  if (!payload.name || !payload.email || !payload.message || !payload.reason) throw new Error('Please complete your name, reason, email and message.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) throw new Error('Please enter a valid email address.');
  if (!reasons.some(([value]) => value === payload.reason)) throw new Error('Please select a reason for reaching out.');
  const prefix = contextPrefix(letter);
  if (prefix) payload.message = `${prefix}\n\n${payload.message}`;
  for (const [key,max] of Object.entries(limits)) if (payload[key].length > max) throw new Error(`${key === 'message' ? 'Message including selected context' : key} must be ${max} characters or fewer.`);
  // The server, not the client, decides whether a honeypot submission is valid.
  payload.website = clean(letter.website);
  return payload;
}
export function secondsRemaining(now = Date.now(), storage) {
  let stored = 0;
  try { stored = Number((storage ?? globalThis.sessionStorage)?.getItem(storageKey)) || 0; } catch { /* storage unavailable */ }
  return Math.max(0, Math.min(30, Math.ceil((Math.max(stored,lastSuccess) + cooldownMs - now) / 1000)));
}
export function markSuccess(now = Date.now(), storage) {
  lastSuccess = now;
  try { (storage ?? globalThis.sessionStorage)?.setItem(storageKey,String(now)); } catch { /* memory fallback */ }
}
export const submissionPending = () => inFlight;
export async function submitLetter(letter, fetcher = globalThis.fetch) {
  if (inFlight) throw new Error('A letter is already being submitted.');
  if (secondsRemaining()) throw new Error('Please wait before sending another letter.');
  const payload = buildContactPayload(letter);
  inFlight = true;
  try {
    let response;
    try { response = await fetcher('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); }
    catch { throw new Error('The connection was interrupted. Delivery could not be confirmed. Check before sending again.'); }
    let result;
    try { result = await response.json(); } catch { throw new Error('The server returned an unexpected response. Delivery could not be confirmed.'); }
    if (!response.ok || result?.status !== 'success') throw new Error(typeof result?.message === 'string' ? result.message : 'Delivery could not be confirmed. Please try again later.');
    markSuccess();
    return result;
  } finally { inFlight = false; }
}
