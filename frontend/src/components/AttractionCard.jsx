import { ExternalLink, LocateFixed, MapPin } from "lucide-react";

import { hasLocation } from "../researchResult";

const unavailable = {
  ambiguous: "Location unavailable · multiple matches",
  provider_error: "Location unavailable · geocoder offline",
  unmatched: "Location unavailable · no reliable match"
};

export default function AttractionCard({ place, selected, onLocate }) {
  return (
    <article id={place.id} aria-current={selected || undefined}
      className={`rounded-md border p-4 transition-colors ${selected ? "border-emerald-400 bg-emerald-950/40" : "border-slate-700 bg-slate-900/60"}`}>
      <div className="flex items-start gap-3">
        <span className="rounded-md bg-emerald-400/10 px-2 py-1 font-mono text-sm text-emerald-300">{place.rank}</span>
        <div>
          <p className="text-xs text-slate-400">{place.category}{place.isOutsideCity && " · Nearby attraction"}</p>
          <h4 className="font-serif text-xl leading-tight">{place.name}</h4>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">{place.description}</p>
      <p className="mt-2 flex items-start gap-2 text-xs text-slate-400"><MapPin size={14} className="mt-0.5 shrink-0" />{place.address || [place.city, place.country].filter(Boolean).join(", ") || "Address unavailable"}</p>
      <h5 className="mt-4 text-xs font-semibold text-slate-200">Why it ranks</h5>
      <p className="mt-1 text-sm text-slate-300">{place.popularityReason}</p>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 text-xs">
        {place.sourceUrls.map((url, i) => <a key={url} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-300 hover:underline">Source {i + 1}<ExternalLink size={12} /></a>)}
      </div>
      {hasLocation(place)
        ? <button onClick={() => onLocate(place)} className="mt-4 flex min-h-10 items-center gap-2 rounded-lg bg-emerald-400/10 px-3 text-sm text-emerald-300 hover:bg-emerald-400/20"><LocateFixed size={16} />View on map</button>
        : <p className="mt-4 text-xs text-amber-200">{place.failureReason ? `Location unavailable: ${place.failureReason}` : unavailable[place.geocodingStatus] || "Location unavailable"}</p>}
    </article>
  );
}
