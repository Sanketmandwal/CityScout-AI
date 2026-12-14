import { useState } from "react";
import { AlertCircle, Compass, LoaderCircle, MapPin } from "lucide-react";
import DestinationSearch from "./components/DestinationSearch";
import ResearchResults from "./components/ResearchResults";
import { normalizeResult } from "./researchResult";

const API_URL = (import.meta.env.VITE_API_URL?.trim() || "http://localhost:5000").replace(/\/+$/, "");

export default function App() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleResearch() {
    const researchQuery = query.trim();

    if (!researchQuery || loading) return;

    setQuery(researchQuery);
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(
        `${API_URL}/api/research`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            query: researchQuery
          })
        }
      );

      const data = await response.json().catch(() => null);
      if (!data) {
        throw new Error(`The research endpoint returned HTTP ${response.status} without a JSON response. Check the backend URL and service status.`);
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Research failed."
        );
      }

      const normalized = normalizeResult(data);
      if (!normalized) {
        throw new Error("The backend returned an invalid research response.");
      }
      setResult(normalized);

    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Unable to connect to the backend. Make sure the server is running."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#15201e] text-[#f7f2e5] selection:bg-emerald-400 selection:text-emerald-950 [&_button:enabled]:cursor-pointer [&_button:disabled]:cursor-not-allowed [&_button:disabled]:opacity-50">

      {/* Navbar */}
      <header className="mx-auto flex h-[72px] w-[92%] max-w-[1180px] items-center justify-between border-b border-[#3d4c46]">
        <div className="flex items-center gap-2.5">
          <div className="text-[#c6e6ae]">
            <MapPin size={24} />
          </div>

          <h1 className="text-[22px] font-semibold tracking-tight">CityScout<span className="font-normal text-[#b7c3bc]"> AI</span></h1>
        </div>
        <a className="hidden items-center gap-2.5 text-sm text-[#b7c3bc] sm:flex" href="#destination"><Compass size={16} /> Destination search</a>
      </header>

      <main className="mx-auto w-[92%] max-w-[1180px] flex-1 pb-12">
        <DestinationSearch
          query={query}
          onQueryChange={setQuery}
          onSearch={handleResearch}
          hasResult={Boolean(result)}
          loading={loading}
        />

        {/* Error state */}
        {error && (
          <div className="mt-5 flex items-start gap-3 rounded-lg border border-rose-800 bg-rose-950 p-4 text-rose-200 [&>svg]:shrink-0" role="alert">
            <AlertCircle size={21} />
            <div>
              <strong>Research error</strong>
              <p className="mt-1 text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <section
            className="mt-8 rounded-xl border border-[#3d4c46] bg-[#1a2724] px-5 py-12 text-center"
            aria-live="polite"
          >
            <LoaderCircle className="mx-auto mb-3 text-emerald-300 motion-safe:animate-spin" size={22} />
            <h3>Researching your destination</h3>
            <p className="mt-2 text-sm text-slate-300">Gathering sources and checking locations.</p>
          </section>
        )}

        {/* Research results */}
        {result && (
          <ResearchResults result={result} query={query} onError={setError} />
        )}

      </main>

      <footer className="flex flex-col items-center justify-between gap-3 border-t border-[#3d4c46] px-[6%] py-6 text-xs text-[#b7c3bc] sm:flex-row">
        <span>CityScout AI</span>
        <a href="#destination">Back to search</a>

      </footer>

    </div>
  );
}
