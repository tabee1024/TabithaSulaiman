import { useEffect, useRef, useState } from 'react';
import { emptyLetter, limits, verbs, topics, reasons, messageBudget, secondsRemaining, submissionPending, submitLetter } from './contactLetterModel.mjs';

function PostalAnimation({ name }) {
  return <div className="ts-post-stage" aria-hidden="true"><div className="ts-post-scene"><div className="ts-post-mail">
    <div className="ts-post-back"/><div className="ts-post-sheet">
      <div className="ts-post-panel ts-post-top"><b>Hi Tabitha,</b><i className="ts-post-ink"/></div>
      <div className="ts-post-panel ts-post-middle"><i className="ts-post-ink"/><i className="ts-post-ink"/><i className="ts-post-ink"/></div>
      <div className="ts-post-panel ts-post-bottom"><span>Best,</span><b>{name}</b></div>
    </div><div className="ts-post-pocket"/><div className="ts-post-flap"/><div className="ts-post-stamp">TS.</div>
  </div></div></div>;
}
function Optional({children}) { return <span className="ts-letter-optional">{children}<small>(Optional)</small></span>; }
export default function ContactForm() {
  const [letter,setLetter] = useState(emptyLetter);
  const [phase,setPhase] = useState('idle');
  const [feedback,setFeedback] = useState('');
  const [seconds,setSeconds] = useState(secondsRemaining);
  const [otherPending,setOtherPending] = useState(submissionPending);
  const [open,setOpen] = useState(false);
  const mounted = useRef(false), locked = useRef(false), animation = useRef(null), topicBox = useRef(null), topicButton = useRef(null), status = useRef(null);
  const busy = phase === 'sending' || phase === 'folding';
  const budget = messageBudget(letter);
  useEffect(() => {
    mounted.current = true;
    const tick = () => { setSeconds(secondsRemaining()); setOtherPending(submissionPending()); };
    tick(); const timer = setInterval(tick, 500);
    return () => { mounted.current = false; clearInterval(timer); clearTimeout(animation.current); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!topicBox.current?.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === 'Escape') { e.preventDefault(); setOpen(false); topicButton.current?.focus(); } };
    document.addEventListener('pointerdown',outside); document.addEventListener('keydown',escape);
    return () => { document.removeEventListener('pointerdown',outside); document.removeEventListener('keydown',escape); };
  }, [open]);
  useEffect(() => { if (phase === 'success' || phase === 'error') status.current?.focus({preventScroll:true}); },[phase]);
  const update = (key,value) => { setLetter(old => ({...old,[key]:value})); if (phase === 'error' || phase === 'success') { setPhase('idle');setFeedback(''); } };
  const field = (key,placeholder,autoComplete,type='text') => <input className={`ts-letter-blank ts-letter-${key}`} id={`ts-contact-${key}`} name={key} type={type} value={letter[key]} placeholder={placeholder} autoComplete={autoComplete} aria-label={key==='title'?'Your role (optional)':key==='company'?'Organization (optional)':key==='name'?'Your name':'Your email address'} maxLength={limits[key]} required={key==='name'||key==='email'} onChange={e=>update(key,e.target.value)}/>;
  function complete() { locked.current=false;setLetter(emptyLetter());setPhase('success');setFeedback('Your letter was received. Thank you for reaching out!');setSeconds(secondsRemaining()); }
  async function send(e) {
    e.preventDefault(); if (locked.current || secondsRemaining() || submissionPending()) return;
    locked.current=true;setOpen(false);setPhase('sending');setFeedback('Sending your letter…');
    try {
      await submitLetter(letter);
      if (!mounted.current) return;
      setSeconds(secondsRemaining());
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) complete();
      else {setPhase('folding');setFeedback('Letter received. Sealing the envelope…');animation.current=setTimeout(complete,2650);}
    } catch (error) {
      locked.current=false;
      if (mounted.current) {setPhase('error');setFeedback(error.message || 'Unable to send your letter. Please try again later.');}
    }
  }
  return <form className="ts-contact-letter" onSubmit={send} aria-labelledby="ts-letter-title" aria-busy={busy}>
    <div className="ts-letter-top"><span>To: Tabitha Sulaiman</span><span className="ts-letter-stamp" aria-hidden="true">TS.</span></div>
    <h2 id="ts-letter-title">Hi Tabitha,</h2>
    <fieldset className="ts-letter-fields" disabled={busy||otherPending}>
      <div className="ts-contact-honeypot" aria-hidden="true"><label htmlFor="ts-contact-website">Leave this field empty</label><input id="ts-contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={letter.website} onChange={e=>update('website',e.target.value)}/></div>
      <p className="ts-letter-line">I'm {field('name','your name','name')}.</p>
      <p className="ts-letter-line">I currently <Optional><select className="ts-letter-blank ts-letter-verb" name="verb" aria-label="What you do with products (optional)" value={letter.verb} onChange={e=>update('verb',e.target.value)}><option value="">select an action</option>{verbs.map(v=><option key={v}>{v}</option>)}</select></Optional> products as a <Optional>{field('title','your role','organization-title')}</Optional> at <Optional>{field('company','organization','organization')}</Optional>.</p>
      <p className="ts-letter-line">I'm reaching out <select className="ts-letter-blank ts-letter-reason" name="reason" aria-label="Reason for reaching out" required value={letter.reason} onChange={e=>update('reason',e.target.value)}><option value="" disabled>select a reason</option>{reasons.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>,</p>
      <div className="ts-letter-line">and would love to talk about <Optional><span className="ts-letter-topic-box" ref={topicBox}><button ref={topicButton} className="ts-letter-topic-toggle" type="button" aria-expanded={open} aria-controls="ts-letter-topics" onClick={()=>setOpen(v=>!v)}><span>{letter.topics.length ? letter.topics.join(', ') : 'select topics'}</span><span aria-hidden="true">⌄</span></button>{open&&<div className="ts-letter-topic-menu" id="ts-letter-topics"><fieldset><legend>Select any that apply</legend>{topics.map(t=><label key={t}><input type="checkbox" checked={letter.topics.includes(t)} onChange={e=>update('topics',e.target.checked?[...letter.topics,t]:letter.topics.filter(x=>x!==t))}/>{t}</label>)}</fieldset><button type="button" className="ts-letter-topic-done" onClick={()=>{setOpen(false);topicButton.current?.focus();}}>Done ✓</button></div>}</span></Optional>.</div>
      <div className="ts-letter-message"><label htmlFor="ts-contact-message">Here's a little more about why I'm reaching out:</label><textarea id="ts-contact-message" name="message" value={letter.message} onChange={e=>update('message',e.target.value)} maxLength={budget} required rows={5} placeholder="Tell me what's on your mind…" aria-describedby="ts-letter-count"/><p id="ts-letter-count" className="ts-letter-count" data-over={letter.message.length>budget}>{letter.message.length.toLocaleString('en-US')} / {budget.toLocaleString('en-US')}{budget<limits.message?' · remaining limit includes selected context':''}</p></div>
      <p className="ts-letter-line">You can reach me at {field('email','your email address','email','email')}.</p>
      <div className="ts-letter-bottom"><span>Looking forward to hearing from you!</span><span className="ts-letter-signature" aria-hidden="true">{letter.name.trim() || 'Your name'}</span></div>
      <button className="ts-letter-send" type="submit" disabled={busy||otherPending||seconds>0||letter.message.length>budget}>{busy ? (phase==='folding'?'Sealing letter…':'Sending letter…') : otherPending?'Sending another letter…':seconds>0?`Send another in ${seconds}s`:'Send letter'} <span aria-hidden="true">↗</span></button>
    </fieldset>
    <p className="ts-letter-note">Name, reason, message and email are required. Your letter is submitted through this site's contact form; the information you provide is used to respond to you.</p>
    <p ref={status} tabIndex={-1} className="ts-letter-status" data-phase={phase} role="status" aria-live="polite">{feedback}</p>
    {phase==='folding'&&<PostalAnimation name={letter.name.trim()}/>}
  </form>;
}
