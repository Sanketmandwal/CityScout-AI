import { lazy, Suspense, useState } from "react";
import { FileText, Layers, MapPin, Workflow } from "lucide-react";
import { extractionMessages } from "../researchResult";
import ActivityTab from "./ActivityTab";
import ReportTab from "./ReportTab";
import ResultStats from "./ResultStats";
import SourcesTab from "./SourcesTab";

const AttractionMap = lazy(() => import("./AttractionMap"));

const tabs = [
  { id: "map", label: "Explore map", Icon: MapPin },
  { id: "report", label: "Research report", Icon: FileText },
  { id: "activity", label: "Agent activity", Icon: Workflow },
  { id: "sources", label: "Sources", Icon: Layers }
];

export default function ResearchResults({ result, query, onError }) {
  const [activeTab, setActiveTab] = useState(result.attractions.length ? "map" : "report");

  return (
    <section className="mt-8">

      {extractionMessages[result.extractionStatus] && (
        <p role="status" className="mb-4 rounded-lg border border-amber-400/30 bg-amber-950/30 p-4 text-sm text-amber-200">
          {extractionMessages[result.extractionStatus]}
        </p>
      )}
      <ResultStats result={result} />

      <div className="overflow-hidden rounded-xl border border-[#3d4c46] bg-[#1a2724]">

        <div className="flex flex-wrap gap-x-2 border-b border-[#3d4c46] px-2 sm:px-5">
          {tabs.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setActiveTab(id)} aria-pressed={activeTab === id}
              className="flex items-center gap-2 border-b-2 border-transparent px-3 py-4 text-xs whitespace-nowrap text-[#b7c3bc] aria-pressed:border-[#c6e6ae] aria-pressed:text-[#c6e6ae] sm:text-sm">
              <Icon size={17} />
              {label}
            </button>
          ))}
        </div>

        {activeTab === "map" && <Suspense fallback={<p className="p-6 text-slate-400">Loading map...</p>}><AttractionMap attractions={result.attractions} extractionStatus={result.extractionStatus} /></Suspense>}

        {activeTab === "report" && <ReportTab result={result} query={query} onError={onError} />}

        {activeTab === "activity" && <ActivityTab logs={result.logs} steps={result.steps} />}

        {activeTab === "sources" && <SourcesTab sources={result.sources} />}
      </div>

      <p className="mt-5 text-center text-xs leading-relaxed text-slate-400">
        AI-generated research may contain
        inaccuracies. Popularity estimates
        are not verified visitor statistics.
      </p>
    </section>
  );
}
