import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import usePublicProjects from '../../hooks/usePublicProjects';
import ArchiveEntry from './ArchiveEntry';
import { categories, facets, sorts, archiveRecord, readArchive, archiveParams, matches, optionsFor, sortRecords } from './archiveModel';


const empty = () => ({skill:[],tech:[],aspect:[]});
const positions = new Map();
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export default function WorkArchive() {
  const {projects,isLoading,error,reload}=usePublicProjects();
  const location=useLocation(),navigate=useNavigate(),navigationType=useNavigationType();
  const state=useMemo(()=>readArchive(new URLSearchParams(location.search)),[location.search]);
  const records=useMemo(()=>projects.filter(p=>p&&p.id!=null&&String(p.id).trim()).map(archiveRecord),[projects]);
  const visible=useMemo(()=>sortRecords(records.filter(r=>matches(r,state)),state.sort),[records,state]);
  const [openFacet,setOpenFacet]=useState('');
  const trayId=useId(),archiveRef=useRef(null),resultsRef=useRef(null),oldRects=useRef(null),pendingScroll=useRef(null),handledKey=useRef(null);
  const previousKey=useRef(null), leaving=useRef(false);
  const count=facets.reduce((n,{key})=>n+state.selections[key].length,0);
  const returnTo=location.pathname+location.search+'#work-archive';
  function remember(){positions.set(location.key,window.scrollY);if(positions.size>80)positions.delete(positions.keys().next().value);}
  useEffect(()=>{const save=()=>{if(!leaving.current&&!pendingScroll.current)remember();};window.addEventListener('scroll',save,{passive:true});return()=>window.removeEventListener('scroll',save);},[location.key]);
  // Explicit collage links scroll to the archive. Browser Back restores the
  // previous position after the API data is ready, rather than before layout.
  useLayoutEffect(()=>{
    if(handledKey.current===location.key)return;
    handledKey.current=location.key;
    leaving.current=false;
    const local=location.state?.archiveControls&&previousKey.current!==null&&navigationType!=='POP';
    previousKey.current=location.key;
    if(local){pendingScroll.current=null;return;}
    setOpenFacet('');
    pendingScroll.current=navigationType==='POP'&&positions.has(location.key)?{y:positions.get(location.key)}:location.hash==='#work-archive'?{anchor:true}:null;
  },[location.key,location.hash,location.state,navigationType]);
  useLayoutEffect(()=>{
    if(isLoading||!pendingScroll.current)return;
    const task=pendingScroll.current;
    const frame=requestAnimationFrame(()=>{
      pendingScroll.current=null;
      if(task.anchor)archiveRef.current?.scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'});
      else window.scrollTo({top:task.y,behavior:'instant'});
    });
    return()=>cancelAnimationFrame(frame);
  },[location.key,isLoading,visible.length]);
  function capture(){
    oldRects.current=new Map([...resultsRef.current?.querySelectorAll('[data-entry]')||[]].map(el=>[el.dataset.entry,el.getBoundingClientRect()]));
  }
  function update(next,{replace=true}={}){
    capture();remember();
    navigate({pathname:location.pathname,search:`?${archiveParams(next)}`,hash:'#work-archive'},{replace,state:{archiveControls:true},preventScrollReset:true});
  }
  useLayoutEffect(()=>{
    const previous=oldRects.current;oldRects.current=null;
    if(!previous||reduced())return;
    const running=[...resultsRef.current?.querySelectorAll('[data-entry]')||[]].map((el,i)=>{
      const old=previous.get(el.dataset.entry),now=el.getBoundingClientRect();
      return el.animate?.(old?[{transform:`translate(${old.left-now.left}px,${old.top-now.top}px)`,opacity:.8},{transform:'none',opacity:1}]:[{transform:'translateY(13px)',opacity:0},{transform:'none',opacity:1}],{duration:450,delay:Math.min(i*28,120),easing:'cubic-bezier(.16,1,.3,1)'});
    });
    return()=>running.forEach(a=>a?.cancel());
  },[visible,state.view]);
  function toggle(key,value){
    const selected=state.selections[key],has=selected.some(x=>x.toLowerCase()===value.toLowerCase());
    update({...state,selections:{...state.selections,[key]:has?selected.filter(x=>x.toLowerCase()!==value.toLowerCase()):[...selected,value]}});
  }
  function changeCategory(category){setOpenFacet('');if(category===state.category&&!count)return;update({...state,category,selections:empty()},{replace:false});}
  const options=openFacet?optionsFor(records,state,openFacet):[];
  return <section ref={archiveRef} className="ts-work-archive" id="work-archive" aria-label="Work archive">
    <div className="ts-archive-head"><h2>All work.</h2><div className="ts-archive-modes" role="group" aria-label="Archive view">{['collection','index'].map(view=><button key={view} type="button" aria-pressed={state.view===view} onClick={()=>{if(view!==state.view)update({...state,view});}}><span aria-hidden="true">{view==='collection'?'▦':'☷'}</span> {view==='collection'?'Collection':'Index'}</button>)}</div></div>
    <div className="ts-archive-categories" role="group" aria-label="Work categories">{categories.map(({value,label})=><button type="button" key={value} aria-pressed={state.category===value} onClick={()=>changeCategory(value)}>{label}<sup>{records.filter(r=>value==='all'||r.category===value).length}</sup></button>)}</div>
    <div className="ts-archive-filter-deck">
      <div className="ts-archive-facets">{facets.map(({key,label})=><button type="button" key={key} aria-expanded={openFacet===key} aria-controls={trayId} onClick={()=>setOpenFacet(v=>v===key?'':key)}>{label}{state.selections[key].length>0&&<small>{state.selections[key].length}</small>}<b aria-hidden="true">+</b></button>)}<label className="ts-archive-sort">Sort <select value={state.sort} onChange={e=>update({...state,sort:e.target.value})}>{sorts.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>
      <div id={trayId} className="ts-archive-tray" hidden={!openFacet} role="group" aria-label={facets.find(f=>f.key===openFacet)?.label||'Filter options'}>{options.length?options.map(({value,count,selected})=><button key={value.toLowerCase()} type="button" aria-pressed={selected} onClick={()=>toggle(openFacet,value)}><span>{value}</span><small>{count}</small></button>):<p>No available values</p>}</div>
      {count>0&&<div className="ts-archive-active">{facets.flatMap(({key,label})=>state.selections[key].map(v=><button key={`${key}:${v}`} type="button" aria-label={`Remove ${v} from ${label}`} onClick={()=>toggle(key,v)}>{v} ×</button>))}<button className="ts-archive-clear" type="button" onClick={()=>update({...state,selections:empty()})}>Clear all</button></div>}
    </div>
    <p className="ts-archive-count" role="status">{isLoading?'Loading work…':error?'':`${visible.length} ${visible.length===1?'entry':'entries'}`}</p>
    {error&&!isLoading?<div className="ts-archive-status" role="alert"><p>{error}</p><button type="button" onClick={reload}>Try again</button></div>:null}
    {!error&&!isLoading&&!visible.length?<div className="ts-archive-status"><p>{records.length?'No entries match these filters.':'No published work yet.'}</p>{count>0&&<button type="button" onClick={()=>update({...state,selections:empty()})}>Clear filters</button>}</div>:null}
    <div ref={resultsRef} className={`ts-archive-grid${state.view==='index'?' ts-archive-index':''}`}>
      {!isLoading&&!error&&visible.map(record=><ArchiveEntry key={record.id} record={record} view={state.view} returnTo={returnTo} onOpen={()=>{remember();leaving.current=true;window.scrollTo({top:0,behavior:'instant'});}}/>)}
    </div>
  </section>;
}
