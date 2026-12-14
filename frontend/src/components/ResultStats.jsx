import { Clock, Compass, Globe, MapPin } from "lucide-react";
import { hasLocation } from "../researchResult";

function StatCard({ icon, value, label }) {
  return (
    <div className="flex flex-col gap-1 px-3 py-4">
      <div className="text-[#c6e6ae] [&_svg]:size-5">{icon}</div>
      <strong className="text-[28px] tracking-tight">{value}</strong>
      <span className="text-xs text-[#b7c3bc]">{label}</span>
    </div>
  );
}

export default function ResultStats({ result }) {
  return (
    <div className="mb-5 grid grid-cols-2 border-y border-[#3d4c46] sm:grid-cols-4">

      <StatCard
        icon={<Clock />}
        value={`${Number(
          result.duration
        ).toFixed(2)}s`}
        label="Research time"
      />

      <StatCard
        icon={<Globe />}
        value={result.sources?.length || 0}
        label="Sources retrieved"
      />

      <StatCard
        icon={<Compass />}
        value={result.attractions.length || (result.extractionStatus === "no_attractions" ? 0 : "\u2014")}
        label="Validated attractions"
      />
      <StatCard
        icon={<MapPin />}
        value={result.attractions?.filter(hasLocation).length || 0}
        label="Locations mapped"
      />
    </div>
  );
}
