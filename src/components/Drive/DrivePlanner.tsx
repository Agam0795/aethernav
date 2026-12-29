import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowDownUp, ArrowRight, BedDouble, Bookmark, Camera, Car, Check, ChevronDown, ChevronRight, Clock3, Copy, ExternalLink, Map, MapPin, Moon, Navigation, RotateCcw, Route, Share2, Trash2, X } from 'lucide-react';
import { cities, clock, closest, duration, minutes, schedule, type Place, type Road, type Visit } from './plan';
import { routes, useSights, waypoints } from './discovery';
import { Hotels, matches, PlaceField, search, SightRow } from './Places';
import { colors, DriveMap } from './DriveMap';
import './drive.css';

type Trip = { ends:Place[]; start:string; stop:string; index:number; visits:Visit[] };
const example:Trip = { ends:cities.slice(0,2), start:'09:00', stop:'18:00', index:0, visits:[] };
const key = 'aether-drive-trips';
const readSaved = ():Trip[] => {try {return JSON.parse(localStorage.getItem(key) || '[]');} catch {return [];}};
const isPlace = (p:Place)=> typeof p?.name === 'string' && p.coordinates?.length === 2 && p.coordinates.every(Number.isFinite);
function fromURL():Trip {
  try {
    const query = new URLSearchParams(location.search).get('trip');
    if (query) {
      const t:Trip = JSON.parse(query);
      if (t.ends.length===2 && t.ends.every(isPlace) && t.visits.length<=8 && t.visits.every(v=>isPlace(v) && Number.isInteger(v.minutes) && v.minutes>0) &&
        [t.start,t.stop].every(s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) && minutes(t.stop)-minutes(t.start)>=15 &&
        t.visits.every(v=>v.minutes<=minutes(t.stop)-minutes(t.start)) && [0,1,2].includes(t.index)) return t;
    }
  } catch { /* Ignore malformed links. */ }
  return example;
}

async function withStops(base:Road, stops:Visit[], ends:Place[], signal:AbortSignal) {
  const via = waypoints(base,stops);
  const [road] = await routes([ends[0].coordinates,...via.map(v=>v.coordinates),ends[1].coordinates],signal);
  const visits = via.flatMap((v,i)=>v.visit ? [{ ...stops.find(s=>s.name===v.name)!, at:road.viaTimes[i] }] : []);
  return {road:{...road,via:base.via},visits};
}

type Panel = 'sights'|'hotels'|'itinerary'|'saved'|'share';
export function DrivePlanner({live}:{live:()=>void}) {
  const [initial] = useState(fromURL);
  const [ends,setEnds] = useState(initial.ends);
  const [fields,setFields] = useState(initial.ends.map(p=>({text:p.name, place:p as Place|undefined})));
  const [hours,setHours] = useState([initial.start,initial.stop]);
  const [start,stop] = hours.map(minutes);
  const [choices,setChoices] = useState<Road[]>([]);
  const [index,pick] = useState(initial.index);
  const [custom,setCustom] = useState<{road:Road;visits:Visit[]}>();
  const [panel,open] = useState<Panel>();
  const [featured,feature] = useState('');
  const [night,selectNight] = useState(0);
  const [saved,setSaved] = useState(readSaved);
  const [copied,copy] = useState(false);
  const [busy,loading] = useState(true);
  const [error,warn] = useState('');
  const [mobileMap,showMap] = useState(false);
  const request = useRef<AbortController | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const base = choices[index];
  const roads = useMemo(()=>custom ? choices.map((r,i)=>i===index?custom.road:r) : choices,[custom,index,choices]);
  const road = roads[index];
  const visits = custom?.visits || [];
  const sights = useSights(base);
  const valid = stop-start>=15 && visits.every(v=>v.minutes<=stop-start);
  const plan = useMemo(()=>road && valid ? schedule(road,start,stop,custom?.visits) : undefined,[road,start,stop,valid,custom]);
  const trip:Trip = { ends,start:hours[0],stop:hours[1],index,visits };
  const id = JSON.stringify(trip);
  const isSaved = saved.some(t=>JSON.stringify(t)===id);
  const link = location.origin + location.pathname + '?trip=' + encodeURIComponent(id);
  const changed = fields.some((f,i)=>f.place!==ends[i]);
  const issue = valid ? error : 'End at least 15 minutes after the start and allow enough time for each visit.';
  function begin() {
    request.current?.abort();
    request.current = new AbortController();
    warn(''); loading(true);
    return request.current.signal;
  }
  async function load(t:Trip, signal = begin()) {
    try {
      const options = await routes(t.ends.map(p=>p.coordinates),signal);
      const i = options[t.index] ? t.index : 0;
      const edited = t.visits.length ? await withStops(options[i],t.visits,t.ends,signal) : undefined;
      if (signal.aborted) return;
      setEnds(t.ends);setFields(t.ends.map(place=>({text:place.name,place})));
      setHours([t.start,t.stop]);setChoices(options);pick(i);setCustom(edited);
      open(undefined);
      return true;
    } catch {
      if (!signal.aborted) warn('No road route available. Check the places or try again.');
    } finally { if(!signal.aborted) loading(false); }
  }
  useEffect(()=>{load(initial);return ()=>request.current?.abort();},[]);
  useEffect(()=>{
    if (panel) {dialog.current?.showModal();dialog.current?.scrollTo(0,0);}
    else dialog.current?.close();
  },[panel]);

  async function submit(e:FormEvent) {
    e.preventDefault();
    if(!valid) return;
    const signal = begin();
    const points = await Promise.all(fields.map(async f=>f.place || matches(f.text).find(p=>p.name.toLowerCase()===f.text.trim().toLowerCase()) ||
      (f.text.trim() ? (await search(f.text,signal))[0]:undefined)));
    if(signal.aborted) return;
    if(!points[0] || !points[1] || points[0].coordinates.join()===points[1].coordinates.join()) {
      warn('Choose two different places from the search results.');loading(false);return;
    }
    const ok = await load({...trip,ends:[points[0],points[1]],index:changed?0:index,visits:changed?[]:visits},signal);
    if(ok && window.innerWidth<=760) showMap(true);
  }
  function choose(i:number) {
    if (i===index || busy) return;
    pick(i);setCustom(undefined);warn('');
  }
  async function toggle(p:Visit) {
    const next = visits.some(v=>v.name===p.name) ? visits.filter(v=>v.name!==p.name) : [...visits,p];
    if (next.length>8) return warn('Add up to eight sightseeing stops.');
    const signal = begin();
    try {
      const result = next.length ? await withStops(base,next,ends,signal) : undefined;
      if(!signal.aborted) {setCustom(result);open('itinerary');}
    } catch {if(!signal.aborted) warn('Could not route through this attraction. Try another stop.');}
    finally {if(!signal.aborted) loading(false);}
  }
  function save(items:Trip[]) {
    try {localStorage.setItem(key,JSON.stringify(items));setSaved(items);}
    catch {warn('Storage unavailable. Copy a trip link instead.');}
  }
  function hotels(i:number) {selectNight(i);open('hotels');}
  function spots(p?:Place) {feature(p?.name||'');open('sights');}
  const days = plan?.days || [];
  const nights = days.length-1;
  const ordered = [...sights,...visits.filter(v=>!sights.some(s=>s.name===v.name)).map(v=>({...v,away:closest(base,v).away}))];
  ordered.sort((a,b)=>Number(b.name===featured)-Number(a.name===featured));
  const routeLink = base && 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin='+ends[0].coordinates.slice().reverse().join(',')+
    '&destination='+ends[1].coordinates.slice().reverse().join(',')+'&waypoints='+waypoints(base,visits).map(v=>v.coordinates.slice().reverse().join(',')).join('%7C');
  const titles = {saved:'Saved trips',share:'Share trip',sights:'Tourist spots',hotels:'Overnight stays',itinerary:'Trip itinerary'};
  return <main className={'drive '+(mobileMap?'mobile-map':'')}>
    <header>
      <div className="drive-brand"><span><Navigation size={23} strokeWidth={2.6} fill="white"/></span>Aether<b>Nav</b></div>
      <nav>
        <button className="current" onClick={()=>{open(undefined);showMap(false);}}><Route/>Route planner</button>
        <button onClick={()=>open('saved')}><Bookmark/>Saved trips</button>
        <button onClick={live}><Map/>Live map</button>
      </nav>
      <div className="drive-actions">
        <button disabled={!plan} onClick={()=>{copy(false);open('share');}} title="Share trip"><Share2/><span>Share</span></button>
        <button className="primary" disabled={!plan} onClick={()=>isSaved?open('saved'):save([trip,...saved])} title="Save trip">
          {isSaved?<Check/>:<Bookmark/>}<span>{isSaved?'Saved':'Save trip'}</span></button>
      </div>
    </header>
    <div className="drive-body">
      <aside>
        <form onSubmit={submit}>
          <div className="drive-title"><h1>Plan your trip</h1>
            <button type="button" title="Reset trip" onClick={()=>load(example)}><RotateCcw size={16}/> Reset</button></div>
          <div className="locations">
            <i className="start-dot"/><i className="connector"/><MapPin className="finish-dot" size={22} fill="#ef4444" color="white"/>
            {fields.map((f,i)=><PlaceField key={i} value={f.text} label={i?'To':'From'} onChange={(text,place)=>{
              setFields(fields.map((old,n)=>i===n?{text,place}:old));warn('');
            }}/>)}
            <button type="button" className="swap" title="Swap locations" onClick={()=>setFields([...fields].reverse())}><ArrowDownUp size={17}/></button>
          </div>
          <h3><Clock3 size={16}/> Daily driving hours</h3>
          <div className="drive-hours">{hours.map((value,i)=><label key={i}>
            {clock(minutes(value))}<ChevronDown size={15}/>
            <input aria-label={i?'Stop driving':'Start driving'} type="time" value={value} required
              onChange={e=>{if(e.target.value)setHours(hours.map((v,n)=>n===i?e.target.value:v));}} onClick={e=>e.currentTarget.showPicker?.()}/>
          </label>)}<span>to</span></div>
          {issue && <p role="alert">{issue}</p>}
          <button className="primary find" disabled={busy || !valid}><Route size={19}/>{busy?'Finding routes…':'Find routes'}</button>
        </form>
        <div className="options">
          <h2>Route options {roads.length>0 && <small>{roads.length}</small>}</h2>
          {changed && <p>Showing {ends[0].name} to {ends[1].name} until you find new routes.</p>}
          {busy && !roads.length && <p>Looking up road distances and driving times…</p>}
          {roads.map((r,i)=><button key={i} aria-pressed={i===index} className={'road '+(index===i?'chosen':'')}
            style={{'--route':colors[i]} as React.CSSProperties} onClick={()=>choose(i)}>
            <i/><div><b>{duration(r.minutes)}</b>
              {r.minutes===Math.min(...roads.map(r=>r.minutes)) && <em>Fastest</em>}
              <span>via {r.via}</span></div>
            <strong>{r.km.toLocaleString('en-IN',{maximumFractionDigits:r.km>10?0:1})} km</strong>
          </button>)}
          {roads.length===1 && <p>Only one distinct driving route was found.</p>}
          {visits.length>0 && <p>Switching routes clears the sightseeing stops on this route.</p>}
          {plan && <button className="mobile-toggle primary" onClick={()=>showMap(true)}><Map size={17}/> View map & arrival times</button>}
        </div>
      </aside>
      <section className="drive-map">
        <DriveMap ends={ends} roads={roads} selected={index} choose={choose} days={days} sights={sights} visits={visits} showSight={spots} showHotels={hotels}/>
        <div className="drive-chips">
          <button className="mobile-toggle" onClick={()=>showMap(false)}><Route size={17}/> Routes</button>
          <button disabled={!plan} onClick={()=>spots()}><Camera size={17}/>Tourist spots<ChevronDown size={14}/></button>
          <button disabled={!plan} onClick={()=>hotels(0)}><BedDouble size={18}/>Hotels<ChevronDown size={14}/></button>
        </div>
        {plan && <div className="arrivals">
          {[plan.nonstop,plan.elapsed].map((total,i)=><div key={i} className="arrival">
            <span>{i?<Moon/>:<Car/>}</span><div>
            <h4>{i?'With stays':'Without stays'}</h4>
            <b>{clock(start+total)}</b> <em>Day {Math.floor((start+total)/1440)+1}</em>
            <small>{duration(total)} total{i===1 && (nights ? ' · '+nights+' night'+(nights>1?'s':''):' · No stay needed')}</small>
          </div></div>)}
          <button className="primary" onClick={()=>open('itinerary')}>View itinerary <ArrowRight size={17}/></button>
        </div>}
      </section>
    </div>
    <dialog ref={dialog} onCancel={()=>open(undefined)} onClick={e=>{if(e.target===e.currentTarget)open(undefined);}}>
      <div className="drive-dialog">
        <div className="drive-title"><h2>{panel && titles[panel]}</h2><button title="Close" onClick={()=>open(undefined)}><X size={21}/></button></div>
        {issue && <p role="alert">{issue}</p>}
        {panel==='saved' && <>
          <p>{saved.length?'Saved in this browser.':'Your saved trips will appear here on this device.'}</p>
          {saved.map((t,i)=><div className="saved-row" key={i}>
            <button className="place-row" disabled={busy} onClick={()=>load(t)}><span>{t.ends[0].name} → {t.ends[1].name}
              <small>{clock(minutes(t.start))} – {clock(minutes(t.stop))} · Route {t.index+1}</small></span><ChevronRight size={17}/></button>
            <button title="Delete saved trip" onClick={()=>save(saved.filter((_,n)=>n!==i))}><Trash2 size={16}/></button></div>)}
        </>}
        {panel==='share' && <><p>Anyone with this link can open the trip and its driving hours.</p>
          <input readOnly value={link} onFocus={e=>e.target.select()}/>
          <button className="primary find" onClick={async()=>{try{await navigator.clipboard.writeText(link);copy(true);}catch{dialog.current?.querySelector('input')?.select();}}}>
            {copied?<Check/>:<Copy/>}{copied?'Link copied':'Copy link'}</button></>}
        {panel==='sights' && <>
          <p>Near the route via {base.via}. Adding a visit recalculates the drive and overnight stops.</p>
          {!ordered.length && <p>No nearby attractions found yet. <a className="text-link" target="_blank" rel="noreferrer" href={'https://www.google.com/maps/search/tourist+attractions/@'+base.path[Math.floor(base.path.length/2)].slice().reverse().join(',')+',10z'}>Explore the area</a></p>}
          {ordered.map(p=><SightRow key={p.name} place={p} added={visits.find(v=>v.name===p.name)} busy={busy} limit={stop-start} toggle={toggle}/>)}
        </>}
        {panel==='hotels' && <>
          {!nights ? <p>You can reach {ends[1].name} within your driving hours. No overnight stay is needed.</p> : <>
          <select aria-label="Overnight stop" value={night} onChange={e=>selectNight(+e.target.value)}>
            {days.slice(0,-1).map((d,i)=><option key={i} value={i}>Night {i+1} · Stop at {clock(d.end)}</option>)}
          </select>
          <Hotels point={days[night].until}/></>}
        </>}
        {panel==='itinerary' && plan && <>
          <p>{ends[0].name} → {ends[1].name} via {road.via}<br/>{duration(road.minutes)} driving · {nights} overnight {nights===1?'stay':'stays'}</p>
          {days.map((d,i)=><div className="day-row" key={i}>
            <h3>Day {i+1}<span>{duration(d.driving)} driving</span></h3>
            <p><b>{clock(d.start)}</b> {i?'Resume driving':'Leave '+ends[0].name}</p>
            {d.visits.map(v=><p key={v.name}><b>{clock(v.arrival)}</b> {v.name} · {duration(v.minutes)}
              <button title="Remove visit" disabled={busy} onClick={()=>toggle(v)}><X size={14}/></button></p>)}
            <p><b>{clock(d.end)}</b> {i===nights?'Arrive in '+ends[1].name:'Stop for the night'}</p>
            {i<nights && <button className="text-link" onClick={()=>hotels(i)}><BedDouble size={17}/> See nearby hotels <ChevronRight size={15}/></button>}
          </div>)}
          <button className="text-link" onClick={()=>spots()}><Camera size={17}/> Add sightseeing stops</button>
          <a className="primary find" target="_blank" rel="noreferrer" href={routeLink}>Directions in Google Maps <ExternalLink size={16}/></a>
          <small>Both estimates include selected visits. Times use one time zone and exclude traffic, meal breaks and hotel detours. Google Maps may choose different roads.</small>
        </>}
      </div>
    </dialog>
  </main>;
}
