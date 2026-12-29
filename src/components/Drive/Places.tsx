import { useEffect, useState } from 'react';
import { BedDouble, Check, ExternalLink, LoaderCircle, MapPin, Plus, X } from 'lucide-react';
import { cities, type Place, type Visit } from './plan';
import { hotelLink, mapLink, useHotels, type Sighting } from './discovery';
import type { Coordinates } from '../../types/navigation';

export function matches(q:string) {
  const term = q.trim().toLowerCase().replace('bangalore','bengaluru').replace(/^goa$/,'panaji');
  return cities.filter(c=>c.name.toLowerCase().includes(term));
}

export async function search(query:string, signal?:AbortSignal): Promise<Place[]> {
  const local = matches(query);
  if (!query.trim()) return local;
  try {
    const res = await fetch('/api/geocode?q='+encodeURIComponent(query),{signal});
    const data = await res.json();
    for (const f of data) {
      const name = f.name || f.display_name?.split(',')[0];
      const region = [f.state || f.address?.state, f.country || f.address?.country].filter(Boolean).join(', ') || f.display_name;
      if (name && !local.some(p=>p.name===name && p.region===region))
        local.push({name,region,coordinates:[Number(f.lon),Number(f.lat)]});
    }
  } catch { /* Keep local results offline. */ }
  return local;
}

type FieldProps = {label:string; value:string; onChange:(text:string, place?:Place)=>void};
export function PlaceField({label,value,onChange}: FieldProps) {
  const [open,setOpen] = useState(false);
  const [list,setList] = useState<Place[]>([]);
  const [pending,setPending] = useState(false);
  const [index,focus] = useState(0);
  useEffect(()=>{
    if (!open) return;
    const controller = new AbortController();
    setList(matches(value));
    focus(0);
    setPending(true);
    const timer = setTimeout(async()=>{
      const results = await search(value,controller.signal);
      if (!controller.signal.aborted) {setList(results);setPending(false);}
    },300);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[value,open]);
  function pick(p:Place) {
    setOpen(false);
    onChange(p.name,p);
  }
  return <div className="place-field" onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);}}>
    <label>{label}<input value={value} autoComplete="off" placeholder={label==='From'?'Starting point':'Destination'}
      onFocus={e=>{e.target.select();setOpen(true);}} onClick={()=>setOpen(true)}
      onChange={e=>{onChange(e.target.value);setOpen(true);}} onKeyDown={e=>{
        if(e.key==='Escape') setOpen(false);
        if(!open || !list.length) return;
        if(e.key==='ArrowDown' || e.key==='ArrowUp') {e.preventDefault();focus((index+(e.key==='ArrowDown'?1:-1)+Math.min(6,list.length))%Math.min(6,list.length));}
        if(e.key==='Enter') {e.preventDefault();pick(list[index]);e.currentTarget.blur();}
      }}/></label>
    {open && <div className="place-list">
      {list.slice(0,6).map((p,i)=><button className={index===i?'highlight':''} key={i} type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>pick(p)}>
        <MapPin size={16}/><span>{p.name}<small>{p.region}</small></span></button>)}
      {!list.length && <p>{pending?'Searching…':'No matches found'}</p>}
    </div>}
  </div>;
}

export function Hotels({point}:{point:Coordinates}) {
  const items = useHotels(point);
  return <div className="hotel-block">
    <h4><BedDouble size={18}/> Nearby stays</h4>
    {items === undefined ? <p>Finding hotels…</p> : items.length ? items.map((p,i)=>
      <a className="place-row" href={mapLink(p)} key={i} target="_blank" rel="noreferrer">
        <span>{p.name}<small>{p.away.toFixed(1)} km from stop {p.region && ' · '+p.region}</small></span><ExternalLink size={15}/></a>)
      : <p>No named hotels found here. Check nearby towns before departure.</p>}
    <a className="text-link" href={hotelLink(point)} target="_blank" rel="noreferrer">Find hotels on Google Maps <ExternalLink size={14}/></a>
    <small>Distances are straight-line estimates. Allow extra time to reach the hotel before your cutoff. Confirm availability directly.</small>
  </div>;
}

export function SightRow({place,added,toggle,busy,limit}:{place:Sighting;added?:Visit;toggle:(p:Visit)=>void;busy:boolean;limit:number}) {
  const [length,setLength] = useState(Math.min(limit,60));
  return <div className="sight-row">
    <a href={mapLink(place)} target="_blank" rel="noreferrer">{place.name}<ExternalLink size={14}/></a>
    <small>{place.away.toFixed(1)} km from original route {place.region && ' · '+place.region}</small>
    <div>{added ? <span><Check size={14}/> {added.minutes} min visit</span> :
      <select aria-label="Visit length" value={length} onChange={e=>setLength(+e.target.value)}>
        {[15,30,45,60,90,120,180].filter(n=>n<=limit).map(n=><option value={n} key={n}>{n} min visit</option>)}
      </select>}
      <button className="text-link" disabled={busy} onClick={()=>toggle({...place,minutes:length})}>
      {busy?<LoaderCircle className="spin" size={16}/>:added?<X size={16}/>:<Plus size={16}/>}{added?'Remove':'Add stop'}</button></div>
  </div>;
}
