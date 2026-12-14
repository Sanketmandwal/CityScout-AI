import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { MapPin, MapPinOff } from "lucide-react";
import "leaflet/dist/leaflet.css";
import AttractionCard from "./AttractionCard";

import { hasLocation } from "../researchResult";

function Markers({ places, focus, onSelect }) {
  const map = useMap();
  const markers = useRef(new Map());
  useEffect(() => {
    const points = places.map(p => [p.latitude, p.longitude]);
    if (points.length === 1) map.setView(points[0], 15);
    else map.fitBounds(points, { padding: [32, 32], maxZoom: 16 });
  }, [map, places]);
  useEffect(() => {
    const marker = markers.current.get(focus?.id);
    if (marker) {
      map.setView(marker.getLatLng(), Math.max(map.getZoom(), 15), { animate: false });
      marker.openPopup();
    }
  }, [focus, map]);
  return places.map(p => (
    <Marker key={p.id} position={[p.latitude, p.longitude]} title={p.name} alt={p.name}
      ref={marker => { if (marker) markers.current.set(p.id, marker); else markers.current.delete(p.id); }}
      icon={L.divIcon({ className: "", html: `<span class="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-emerald-800 font-bold text-white shadow-md">${Number(p.rank)}</span>`, iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -14] })}
      eventHandlers={{ click: () => onSelect(p.id) }}>
      <Popup maxWidth={250}>
        <div className="space-y-1.5 text-slate-800">
          <strong>#{p.rank} {p.name}</strong>
          <div className="text-xs text-emerald-800">{p.category}</div>
          <div>{p.description}</div><div className="text-xs">{p.address || "Address unavailable"}</div>
          <a href={`https://www.openstreetmap.org/?mlat=${p.latitude}&mlon=${p.longitude}#map=17/${p.latitude}/${p.longitude}`} target="_blank" rel="noreferrer">View in OpenStreetMap ↗</a>
        </div>
      </Popup>
    </Marker>
  ));
}

export default function AttractionMap({ attractions, extractionStatus }) {
  const places = useMemo(() => attractions.filter(hasLocation), [attractions]);
  const [selected, setSelected] = useState(null);
  const [focus, setFocus] = useState(null);
  const mapPanel = useRef(null);
  const list = useRef(null);
  function selectMarker(id) {
    setSelected(id);
    const card = document.getElementById(id);
    if (card && list.current.scrollHeight > list.current.clientHeight) {
      list.current.scrollTop += card.getBoundingClientRect().top - list.current.getBoundingClientRect().top;
    }
  }
  function locate(place) {
    setSelected(place.id);
    setFocus({ id: place.id });
    mapPanel.current?.scrollIntoView({ block: "nearest" });
  }
  return (
    <section className="p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-semibold">Attraction map</h3>
        <span className="text-sm text-slate-400">{places.length} of {attractions.length} locations mapped</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div ref={mapPanel} className="relative isolate h-[48vh] min-h-72 overflow-hidden rounded-xl border border-slate-700 lg:h-[38rem]">
          {places.length ? <MapContainer center={[places[0].latitude, places[0].longitude]} zoom={14} className="h-full w-full" aria-label="Attraction map">
            <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
            <Markers places={places} focus={focus} onSelect={selectMarker} />
          </MapContainer> : <div className="grid h-full place-content-center justify-items-center gap-3 bg-slate-900 px-6 text-center"><MapPinOff className="text-emerald-300" /><strong>No mapped locations</strong><p className="max-w-xs text-sm text-slate-400">{attractions.length ? "The geocoder could not confirm coordinates for these attractions." : extractionStatus === "no_attractions" ? "The research found no supported attractions for this query." : "A validated attraction list is unavailable for this report."}</p></div>}
        </div>
        <div ref={list} className="flex min-w-0 flex-col gap-3 lg:max-h-[38rem] lg:overflow-y-auto lg:pr-2">
          {attractions.map(p => <AttractionCard key={p.id} place={p} selected={selected === p.id} onLocate={locate} />)}
          {!attractions.length && <p className="rounded-xl border border-slate-700 p-4 text-sm text-slate-400">See the research report for findings and limitations.</p>}
        </div>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400"><MapPin size={13} />Location data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>{attractions.some(p => p.geocodingSource === "geoapify") && <a href="https://www.geoapify.com/" target="_blank" rel="noreferrer">Powered by Geoapify</a>}</p>
    </section>
  );
}
