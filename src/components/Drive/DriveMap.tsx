import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BedDouble, Camera, Car, Focus, Layers, MapPin, Minus, Plus } from 'lucide-react';
import type { Coordinates as Point } from '../../types/navigation';
import { duration, pointAt, type Day, type Place, type Road, type Visit } from './plan';
import type { Sighting } from './discovery';

export const colors = ['#2563eb','#8b5be8','#119d92'];
const styles = [
  { url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution:'<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>' },
  { url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attribution:'Esri, Maxar, Earthstar Geographics, © OpenStreetMap contributors' },
];
const latlng = ([lng,lat]:Point):L.LatLngTuple => [lat,lng];

type Props = {
  ends: Place[]; roads: Road[]; selected: number; choose: (i:number)=>void;
  days: Day[]; sights: Sighting[]; visits: Visit[];
  showSight: (p:Place)=>void; showHotels: (n:number)=>void;
};

export function DriveMap({ends,roads,selected,choose,days,sights,visits,showSight,showHotels}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [map,setMap] = useState<L.Map>();
  const [style,change] = useState(0);
  const [,update] = useState(0);
  const select = useRef(choose);
  select.current = choose;
  useEffect(() => {
    const m = L.map(container.current!,{zoomControl:false,zoomSnap:.05,zoomDelta:.6,minZoom:2,maxZoom:18,zoomAnimation:false})
      .setView([17,75],6);
    m.attributionControl.setPrefix(false);
    const redraw = () => update(n => n+1);
    m.on('move zoom resize',redraw);
    setMap(m);
    return () => { m.off('move zoom resize',redraw); m.remove(); };
  },[]);
  useEffect(() => {
    if (!map) return;
    const s = styles[style];
    const layer = L.tileLayer(s.url,{attribution:s.attribution, maxZoom:19, className:style===0?'road-tiles':''}).addTo(map);
    return () => { layer.remove(); };
  },[map,style]);
  function fit() {
    if (!map) return;
    const bounds = L.latLngBounds(roads.length ? roads.flatMap(r=>r.path.map(latlng)) : ends.map(e=>latlng(e.coordinates)));
    const compact = map.getSize().x < 600;
    if (map.getSize().y < 260) return;
    map.fitBounds(bounds, { paddingTopLeft:[compact ? 38 : 125,compact?75:96],
      paddingBottomRight:[compact ? 55:128,compact?168:155],maxZoom:15,animate:false });
  }
  useEffect(() => {
    if (!map) return;
    const resize = new ResizeObserver(() => { map.invalidateSize(); fit(); });
    resize.observe(container.current!);
    fit();
    return () => resize.disconnect();
  },[map,roads,ends]);
  useEffect(() => {
    if (!map) return;
    const layer = L.layerGroup().addTo(map);
    const order = roads.map((_,i)=>i).sort((a,b)=>Number(a===selected)-Number(b===selected));
    for (const i of order) {
      const line = roads[i].path.map(latlng);
      const active = i === selected;
      const weight = active?6:4.5;
      L.polyline(line,{color:'#fff',weight:weight+3,opacity:.95,interactive:false}).addTo(layer);
      L.polyline(line,{color:colors[i],weight,opacity:active?1:.84}).addTo(layer);
      L.polyline(line,{color:'transparent',weight:18}).on('click',()=>select.current(i)).addTo(layer);
    }
    return () => { layer.remove(); };
  },[map,roads,selected]);

  function pos(p:Point) {
    const pt = map!.latLngToContainerPoint(latlng(p));
    return {left:pt.x,top:pt.y};
  }
  const occupied: {left:number;top:number;w:number;h:number}[] = [];
  function room(p:Point,w:number,h:number) {
    const box = pos(p);
    if (occupied.some(b => Math.abs(b.left-box.left)< (b.w+w)/2 && Math.abs(b.top-box.top)<(b.h+h)/2)) return false;
    occupied.push({...box,w,h});
    return true;
  }
  function overlay() {
    ends.forEach(p=>room(p.coordinates,56,44));
    const hotels = days.slice(0,-1).map((d,i)=> room(d.until,38,38) &&
      <button key={i} title={'Night '+(i+1)+' · Nearby hotels'} style={pos(d.until)} className="pin bedpin" onClick={()=>showHotels(i)}><BedDouble size={18}/></button>);
    const labels = [selected,...roads.map((_,i)=>i).filter(i=>i!==selected)].map(i=>{
      const road = roads[i];
      if (!road) return null;
      const at = [[.51,.44,.57,.35,.7],[.48,.55,.63,.37,.72],[.43,.53,.33,.65,.25]][i];
      const p = at.map(f=>pointAt(road,f*road.minutes)).find(p=>room(p,97,42));
      return p && <button key={i} className={'pin timepin '+(i===selected?'active':'')}
        style={{...pos(p),'--route':colors[i]} as React.CSSProperties} onClick={()=>choose(i)}>
        <Car size={15}/>{duration(road.minutes)}</button>;
    });
    const cameras = [...visits,...sights].map((p,i)=>{
      const added = i<visits.length;
      return (room(p.coordinates,35,36) || added) &&
        <button className={'pin camerapin '+(added?'added':'')} style={pos(p.coordinates)} title={p.name}
          key={i} onClick={()=>showSight(p)}><Camera size={16}/></button>;
    });
    return <div className="pin-layer">{cameras}{hotels}{labels}
      {ends.map((p,i)=><div className={'pin endpoint end'+i} key={i} style={pos(p.coordinates)}>
        {i?<MapPin size={38} fill="#ef4444" color="white"/>:<i/>}<strong>{p.name}</strong>
      </div>)}</div>;
  }
  return <>
    <div ref={container} className="drive-canvas"/>
    {map && overlay()}
    <div className="drive-controls">
      <button title="Change map style" onClick={()=>change(1-style)}><Layers/></button>
      <div><button title="Zoom in" onClick={()=>map?.zoomIn()}><Plus/></button>
      <button title="Zoom out" onClick={()=>map?.zoomOut()}><Minus/></button></div>
      <button title="Fit routes" onClick={fit}><Focus/></button>
    </div>
  </>;
}
