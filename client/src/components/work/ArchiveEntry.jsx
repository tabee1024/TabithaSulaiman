import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import train from '../../assets/images/train-preview.webp';
import verychat from '../../assets/images/verychat-preview.webp';
import { isContextCategory, contextStills, contextMetadata } from './contextArtwork';


const safe = src => typeof src === 'string' && (/^https:\/\//i.test(src)||/^\/(?![\/\\])/.test(src));
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function artworkFor(record) {
  const {project,title,id,category} = record;
  const name = `${title} ${id}`.toLowerCase();
  const kind = /\btrain\b/.test(name) ? 'phone' : /very\s*chat/.test(name) ? 'monitor' : category==='experience'?'experience':category==='communities'?'community':'photo';
  const media = Array.isArray(project.media)?project.media:[];
  const source = media.find(m=>m?.type==='image'&&safe(m.src))?.src || media.find(m=>m?.type==='video'&&safe(m.poster))?.poster || '';
  const fallback = kind==='phone'?train:kind==='monitor'?verychat:'';
  return {kind,source:source||fallback,fallback};
}
function Image({source,fallback='',alt}) {
  const [failed,setFailed] = useState(0);
  const url = failed===0?source:failed===1&&fallback!==source?fallback:'';
  return url?<img src={url} alt={alt} loading="lazy" decoding="async" onError={()=>setFailed(n=>n+1)}/>:<span className="ts-archive-missing">Image unavailable</span>;
}
function ContextArtwork({record}) {
  const stills=contextStills(record.project), metadata=contextMetadata(record.project);
  const [first,second]=stills;
  const kind=record.category==='experience'?'experience':'community';
  return <div className={`ts-archive-art ts-archive-art-${kind} ts-context-art${first?'':' ts-context-no-photo'}${second?' ts-context-pair':''}`}>
    {first&&<div className="ts-context-primary"><Image key={first.src} source={first.src} alt={first.alt||`${record.title} published image`}/></div>}
    {second&&<div className="ts-context-secondary" aria-hidden="true"><Image key={second.src} source={second.src} alt=""/></div>}
    <div className="ts-context-note">
      <strong>{record.title}</strong>
      {metadata.map((value,i)=><span key={i}>{value}</span>)}
      {!first&&<small>No still image published</small>}
    </div>
  </div>;
}
export function ArchiveArtwork({record}) {
  if(isContextCategory(record.category))return <ContextArtwork record={record}/>;
  const {kind,source,fallback}=artworkFor(record);
  return <div className={`ts-archive-art ts-archive-art-${kind}`}>
    {kind==='phone'?<><div className="ts-archive-phone"><div className="ts-archive-phone-screen"><Image key={source} source={source} fallback={fallback} alt={`${record.title} interface`}/></div></div><div className="ts-archive-closeup" aria-hidden="true"><Image key={source} source={source} fallback={fallback} alt=""/></div></>:
    kind==='monitor'?<div className="ts-archive-monitor"><Image key={source} source={source} fallback={fallback} alt={`${record.title} interface`}/><i/></div>:
    source?<div className="ts-archive-photo"><Image key={source} source={source} alt={`${record.title} preview`}/></div>:
    <div className="ts-archive-art-placeholder"><span>{record.title}</span><small>Image unavailable</small></div>}
  </div>;
}
// V15 archive spring constants, scoped to each entry and cancelled on unmount.
function useArchiveSpring(ref,view) {
  useEffect(()=>{
    const el=ref.current;
    if(!el||view==='index')return;
    let pos=[0,0,0],vel=[0,0,0],target=[0,0,0],frame=0,last=0;
    const keys=['--sx','--sy','--sr','--fx','--fy'];
    function reset(){cancelAnimationFrame(frame);frame=0;pos=[0,0,0];vel=[0,0,0];target=[0,0,0];keys.forEach(k=>el.style.removeProperty(k));}
    function tick(t){
      if(reduced()){reset();return;}
      const dt=last?Math.min(.025,(t-last)/1000):.016;last=t;let moving=false;
      for(let i=0;i<3;i++){vel[i]+=((target[i]-pos[i])*165-vel[i]*21)*dt;pos[i]+=vel[i]*dt;if(Math.abs(target[i]-pos[i])>.025||Math.abs(vel[i])>.04)moving=true;else{pos[i]=target[i];vel[i]=0;}}
      [pos[0]+'px',pos[1]+'px',pos[2]+'deg',-pos[0]*.6+'px',pos[1]*.65+'px'].forEach((v,i)=>el.style.setProperty(keys[i],v));
      frame=moving?requestAnimationFrame(tick):0;
    }
    function go(x,y,r){if(reduced()){reset();return;}target=[x,y,r];if(!frame){last=0;frame=requestAnimationFrame(tick);}}
    function move(e){if(e.pointerType==='touch')return;const r=el.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;go(x*21,y*14-7,x*6);}
    const leave=()=>go(0,0,0),focus=()=>go(0,-6,0);
    const press=()=>{if(!reduced())el.querySelector('.ts-archive-art')?.animate?.([{scale:1},{scale:.965},{scale:1}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'})};
    const events={pointermove:move,pointerleave:leave,focus,blur:leave,pointerdown:press};
    Object.entries(events).forEach(([k,v])=>el.addEventListener(k,v));
    return ()=>{Object.entries(events).forEach(([k,v])=>el.removeEventListener(k,v));reset();};
  },[ref,view]);
}
export default function ArchiveEntry({record,view,onOpen,returnTo}) {
  const ref=useRef(null);
  useArchiveSpring(ref,view);
  const summary=record.project.subtitle||record.project.summary||record.project.shortValue||'';
  return <Link ref={ref} className="ts-archive-entry" data-entry={record.id} to={`/projects/${encodeURIComponent(record.id)}`} state={{archiveReturn:returnTo,archiveCategory:record.category}} onClick={e=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)onOpen();}}>
    <figure><ArchiveArtwork record={record}/><span className="ts-archive-open" aria-hidden="true">↗</span></figure>
    <div className="ts-archive-copy"><h3>{record.title}</h3>{summary&&<p>{summary}</p>}<small>{[record.type,...record.skill.slice(0,2)].join(' · ')}</small></div>
    <span className="ts-archive-index-arrow" aria-hidden="true">↗</span>
  </Link>;
}
