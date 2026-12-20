import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import usePublicProjects from '../hooks/usePublicProjects';
import AssociatedWork from '../components/work/AssociatedWork';
import { categoryOf, categories, archiveRecord, sortRecords } from '../components/work/archiveModel';
import { detailLenses, detailStats, detailMedia, safeExternal, list } from '../components/work/detailModel';

import { isContextCategory, contextEvidence } from '../components/work/contextArtwork';

import { detailPresentation, isNumericOutcome } from '../components/work/detailPresentation.mjs';


const allWork = '/projects?category=all#work-archive';
const categoryUrl = category => `/projects?category=${category}#work-archive`;
function EntryNavigation({category='all', returnTo, bottom=false}) {
  const label=categories.find(c=>c.value===category)?.label||'All';
  let back=categoryUrl(category);
  // Accept only the known internal archive URL, never an arbitrary redirect.
  if(typeof returnTo==='string'&&/^\/projects(?:\?[^#]*)?#work-archive$/.test(returnTo)) {
    const url=new URL(returnTo,window.location.origin);
    if(categoryOf(url.searchParams.get('category'))===category) back=returnTo;
  }
  return <nav className={`ts-detail-return${bottom?' ts-detail-return-bottom':''}`} aria-label={bottom?'Continue browsing':'Return to work'}>
    <Link to={back}>← {category==='all'?'Back to work':label}</Link><Link to={allWork}>View all work ↗</Link>
  </nav>;
}
function MediaImage({item,title,...props}) {
  const [failed,setFailed]=useState(false);
  return failed?<div className="ts-detail-placeholder">Image unavailable</div>:<img src={item.src} alt={item.alt||`${title} project image`} onError={()=>setFailed(true)} {...props}/>;
}
function Gallery({media,title,category,projectId}) {
  const presentation=detailPresentation(projectId,category);
  const [mode,setMode]=useState('composition'),[selected,setSelected]=useState(0),[zoom,setZoom]=useState(null);
  const dialog=useRef(null), opener=useRef(null);
  const item=media[selected]||media[0],secondary=media.find((m,i)=>m.type==='image'&&i!==selected&&m.src!==item?.src);
  useEffect(()=>{if(zoom&&dialog.current&&!dialog.current.open)dialog.current.showModal();},[zoom]);
  function inspect(m,event){opener.current=event.currentTarget;setZoom(m);}
  function dismiss(){setZoom(null);opener.current?.focus();}
  if(!item)return <div className="ts-detail-placeholder">{isContextCategory(category)?'No imagery published for this entry.':'Project imagery not published yet.'}</div>;
  return <div className="ts-detail-gallery">
    <div className="ts-detail-media-modes" role="group" aria-label="Image presentation">{['composition','interface'].map(m=><button key={m} type="button" aria-pressed={mode===m} onClick={()=>setMode(m)}>{m==='composition'?'Composition':isContextCategory(category)?'Original':'Interface'}</button>)}</div>
    <div className={`ts-detail-art ${mode==='composition'?'is-composition':''}${isContextCategory(category)?` ts-context-detail-${category}`:''}${secondary?' has-secondary':''}${mode==='composition'?` ts-device-${presentation}`:''}`}>
      <figure className="ts-detail-primary">
        <div className="ts-device-body">
          {item.type==='video'?<video key={item.src} src={item.src} controls playsInline preload="metadata" aria-label={item.alt||title}/>:<button className="ts-detail-photo" type="button" onClick={e=>inspect(item,e)} aria-label="Enlarge project image"><MediaImage key={item.src} item={item} title={title}/></button>}
        </div>
        {item.caption&&<figcaption>{item.caption}</figcaption>}
      </figure>
      {mode==='composition'&&secondary&&<figure className="ts-detail-secondary"><button className="ts-detail-photo" type="button" onClick={e=>inspect(secondary,e)} aria-label="Enlarge supporting image"><MediaImage key={secondary.src} item={secondary} title={title}/></button>{secondary.caption&&<figcaption>{secondary.caption}</figcaption>}</figure>}
    </div>
    {media.length>1&&<div className="ts-detail-media-strip" role="group" aria-label="Select project media">{media.map((m,i)=><button key={`${m.src}-${i}`} type="button" aria-pressed={selected===i} aria-label={`View ${m.alt||m.caption||`${m.type} ${i+1}`}`} onClick={()=>setSelected(i)}>{m.type==='image'?<MediaImage item={m} title={title} loading="lazy"/>:<span>▶ Video</span>}</button>)}</div>}
    {item.type==='image'&&<button className="ts-detail-inspect" type="button" onClick={e=>inspect(item,e)}>View image ↗</button>}
    <dialog ref={dialog} className="ts-detail-dialog" aria-label="Enlarged project image" onClose={dismiss} onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
      {zoom&&<div className="ts-detail-dialog-body"><button type="button" className="ts-detail-close" onClick={()=>dialog.current.close()} autoFocus>Close ×</button><MediaImage key={zoom.src} item={zoom} title={title}/>{zoom.caption&&<p>{zoom.caption}</p>}</div>}
    </dialog>
  </div>;
}
function Lines({items}) {return items.length===1?<p>{items[0]}</p>:<ul>{items.map(item=><li key={item}>{item}</li>)}</ul>;}
function Stats({stats,lens}) {return stats.length>0&&<><div className="ts-detail-stats">{stats.map((s,i)=><div key={`${s.label}-${i}`} className={isNumericOutcome(s.value)?'ts-stat-number':'ts-stat-description'}><strong>{s.value}</strong><span>{s.label}</span></div>)}</div>{lens!=='overview'&&<p className="ts-detail-scope">Project-wide published statistics.</p>}</>;}
function Skills({project,lens}) {const skills=list(project.skills),tools=list(project.tools);return (skills.length>0||tools.length>0)&&<section className="ts-detail-skills"><h3>Skills</h3>{lens!=='overview'&&<p className="ts-detail-scope">Project-wide skills and technologies.</p>}{[[skills,'Capabilities'],[tools,'Technologies']].map(([items,label])=>items.length>0&&<div key={label}><h4>{label}</h4><ul className="ts-detail-tags">{items.map(s=><li key={s}>{s}</li>)}</ul></div>)}</section>;}
function DetailEntry({project,returnTo}) {
  const lenses=detailLenses(project),[active,setActive]=useState('overview'),tabRefs=useRef([]);
  const lens=lenses.find(l=>l.id===active)||lenses[0],category=categoryOf(project.displayType),media=detailMedia(project),stats=detailStats(project);
  const evidence=isContextCategory(category)?contextEvidence(media):media.filter(m=>m.type==='image');
  const {projects}=usePublicProjects();
  const peers=sortRecords(projects.filter(p=>p?.id&&categoryOf(p.displayType)===category).map(archiveRecord),'order');
  const index=peers.findIndex(p=>p.id===String(project.id));
  const previous=index>0?peers[index-1]:null,next=index>=0?peers[index+1]:null;
  function tabKey(event,i){const last=lenses.length-1;let n;if(event.key==='ArrowRight')n=i===last?0:i+1;else if(event.key==='ArrowLeft')n=i===0?last:i-1;else if(event.key==='Home')n=0;else if(event.key==='End')n=last;else return;event.preventDefault();setActive(lenses[n].id);tabRefs.current[n]?.focus();}
  const links=[['GitHub',safeExternal(project.links?.github)],['Live project',safeExternal(project.links?.live)]].filter(([,url])=>url);
  return <main className={`ts-editorial-wrap ts-detail-page${isContextCategory(category)?` ts-detail-${category}`:''}`}>
    <EntryNavigation category={category} returnTo={returnTo}/>
    <header className="ts-detail-feature">
      <div className="ts-detail-copy"><h1>{project.title}</h1>{project.subtitle&&<p className="ts-detail-subtitle">{project.subtitle}</p>}{(project.shortValue||project.summary)&&<p>{project.shortValue||project.summary}</p>}
        <dl className="ts-detail-meta">{[['Role',project.role],['Date',project.date],['Status',project.status],['Location',project.location],['Audience',project.audience]].map(([label,value])=>value&&<div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        {links.length>0&&<div className="ts-detail-links">{links.map(([label,url])=><a key={label} href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}</div>}
      </div>
      <Gallery media={media} title={project.title} category={category} projectId={project.id}/>
    </header>
    <div className="ts-detail-tabs" role="tablist" aria-label="Professional perspectives">{lenses.map((l,i)=><button key={l.id} ref={el=>{tabRefs.current[i]=el;}} type="button" id={`ts-lens-${l.id}`} role="tab" aria-selected={lens.id===l.id} aria-controls="ts-lens-panel" tabIndex={lens.id===l.id?0:-1} onClick={()=>setActive(l.id)} onKeyDown={e=>tabKey(e,i)}>{l.label}</button>)}</div>
    <div className={`ts-detail-lens${evidence.length?'':' ts-detail-lens-text-only'}`} id="ts-lens-panel" role="tabpanel" aria-labelledby={`ts-lens-${lens.id}`} tabIndex={0}>
      <article key={lens.id} className="ts-detail-story">
        {lens.challenge&&<section><h2>Challenge</h2><p>{lens.challenge}</p></section>}
        {lens.approach.length>0&&<section><h2>Approach</h2><Lines items={lens.approach}/></section>}
        {(lens.outcome||stats.length>0)&&<section><h2>Outcome</h2>{lens.outcome&&<p>{lens.outcome}</p>}<Stats stats={stats} lens={lens.id}/></section>}
        <Skills project={project} lens={lens.id}/>
        {lens.notes.length>0&&<section><h2>Additional context</h2><Lines items={lens.notes}/></section>}
      </article>
      {evidence.length>0&&<aside className="ts-detail-evidence" aria-label="Supporting imagery"><Gallery media={evidence} title={project.title} category={category} projectId={project.id}/></aside>}
    </div>
    <AssociatedWork project={project} returnTo={returnTo}/>
    {(previous||next)&&<nav className="ts-detail-sequence" aria-label="Other entries in this category">{[previous,next].map((p,i)=>p?<Link key={p.id} to={`/projects/${encodeURIComponent(p.id)}`} state={{archiveReturn:returnTo}}><span>{i===0?'← Previous':'Next →'}</span><strong>{p.title}</strong></Link>:<span key={i}/>)}</nav>}
    <EntryNavigation category={category} returnTo={returnTo} bottom/>
  </main>;
}
export default function ProjectDetails() {
  const {projectId}=useParams(),location=useLocation();
  const [result,setResult]=useState({id:null,project:null,error:'',notFound:false}),[retry,setRetry]=useState(0);
  useEffect(()=>{const controller=new AbortController();window.scrollTo({top:0,behavior:'instant'});setResult({id:null,project:null,error:'',notFound:false});
    (async()=>{try{const response=await fetch(`/api/projects/${encodeURIComponent(projectId)}`,{signal:controller.signal});if(response.status===404){if(!controller.signal.aborted)setResult({id:projectId,notFound:true});return;}const json=await response.json();if(!response.ok||!json.data)throw new Error(json.message||'Unable to load this entry.');if(!controller.signal.aborted)setResult({id:projectId,project:json.data});}catch(e){if(!controller.signal.aborted)setResult({id:projectId,error:e.message||'Unable to load this entry.'});}})();return()=>controller.abort();},[projectId,retry]);
  if(result.id!==projectId||!result.project)return <main className="ts-editorial-wrap ts-detail-page"><EntryNavigation/><div className="ts-detail-status" role="status"><h1>{result.id!==projectId?'Loading work…':result.notFound?'Entry not found':'Unable to load this entry'}</h1>{result.id===projectId&&result.error&&<><p>{result.error}</p><button type="button" onClick={()=>setRetry(n=>n+1)}>Try again</button></>}</div></main>;
  return <DetailEntry key={projectId} project={result.project} returnTo={location.state?.archiveReturn}/>;
}
