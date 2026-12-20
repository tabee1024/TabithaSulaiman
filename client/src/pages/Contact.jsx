import { useState } from 'react';
import ContactForm from '../components/contact/ContactForm';



const email = 'tabisul04@gmail.com';
function ContactStationery() {
  const [lifted,setLifted] = useState(false);
  const [status,setStatus] = useState('');
  async function copyEmail() {
    try { await navigator.clipboard.writeText(email);setStatus('Email copied.'); }
    catch {setStatus(`Copy this address: ${email}`);}
  }
  return <div className="ts-contact-stationery">
    <button type="button" className="ts-contact-envelope" aria-expanded={lifted} aria-label={lifted?'Lower email stationery':'Lift email stationery'} onClick={()=>setLifted(v=>!v)}>
      <span className="ts-contact-envelope-back"/><span className="ts-contact-envelope-letter"><strong>Tabitha<br/>Sulaiman.</strong><span>{email}</span><small aria-hidden="true">✳</small></span><span className="ts-contact-envelope-fold"/>
    </button>
    <div className="ts-contact-mail-actions"><a href={`mailto:${email}`}>Write an email ↗</a><button type="button" onClick={copyEmail}>Copy email</button></div>
    <p role="status" className="ts-contact-copy-status">{status}</p>
  </div>;
}
export default function Contact() {
  return <main className="ts-editorial-wrap ts-contact-page">
    <div className="ts-contact-layout"><section className="ts-contact-intro" aria-labelledby="ts-contact-heading"><div><h1 id="ts-contact-heading">Get in<br/>touch.</h1><div className="ts-contact-links"><a href={`mailto:${email}`}>Email <span aria-hidden="true">↗</span></a><a href="https://www.linkedin.com/in/tabithasulaiman/" target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗</span></a><a href="https://github.com/tabee1024" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a></div></div><ContactStationery/></section><ContactForm/></div>
  </main>;
}
