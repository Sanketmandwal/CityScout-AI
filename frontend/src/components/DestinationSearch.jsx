import { ArrowRight, LoaderCircle } from "lucide-react";
import coverPhoto from "../assets/shaniwar-wada.jpg";

const suggestions = [
  ["Pune", "Find the top 5 tourist attractions in Pune"],
  ["Mumbai", "Discover historical landmarks in Mumbai"],
  ["Jaipur", "Research popular tourist attractions in Jaipur"],
  ["Hyderabad", "Explore cultural destinations in Hyderabad"]
];

export default function DestinationSearch({ query, onQueryChange, onSearch, hasResult, loading }) {
  const compact = hasResult || loading;

  return (
    <div className={compact ? "pt-7" : "grid items-center gap-8 py-9 md:grid-cols-[1fr_1.02fr] md:gap-[6vw] md:py-[9vh]"}>
      <div className={compact ? "grid min-w-0 items-center gap-4 md:grid-cols-[1fr_2fr]" : "min-w-0"}>
        <h2 className={`font-[Instrument_Serif,Georgia,serif] leading-none tracking-[-0.047em] ${compact ? "text-4xl md:text-5xl" : "text-[clamp(52px,6.8vw,90px)]"}`}>{hasResult ? "Research a destination" : "City field guide"}</h2>
        {!compact && <p className="mt-5 mb-7 max-w-[40ch] leading-relaxed text-[#b7c3bc]">Look up a city's landmarks, see the sources, and find each place on the map.</p>}
        <form
          className="rounded-md bg-[#f6f2e7] p-3.5 text-[#142821] focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-[#8bb986]"
          onSubmit={event => {
            event.preventDefault();
            onSearch();
          }}
        >
          <textarea
            className="w-full resize-y bg-transparent p-1 text-base leading-relaxed placeholder:text-[#56675f] focus:outline-none"
            id="destination"
            aria-label="City or research question"
            value={query}
            onChange={event =>
              onQueryChange(event.target.value)
            }
            placeholder="Which city or landmark?"
            maxLength={500}
            disabled={loading}
            rows={2}
          />

          <div className="flex justify-end">
            <button
              className="inline-flex w-full items-center justify-center gap-3 rounded-sm bg-[#214b3b] px-4 py-2.5 text-sm text-white enabled:hover:bg-[#163d2e] sm:w-auto"
              type="submit"
              disabled={loading || !query.trim()}
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="motion-safe:animate-spin"
                  />
                  Researching...
                </>
              ) : (
                <>
                  Start research
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </div>
        </form>

        {!compact && <div className="mt-5 flex flex-wrap items-center gap-3.5 text-sm">
          <span>Try</span>
          {suggestions.map(([city, prompt]) => <button key={city} type="button" className="underline decoration-[#718778] underline-offset-4 hover:text-[#c6e6ae]"
            onClick={() => { onQueryChange(prompt); document.getElementById("destination")?.focus(); }}>{city}</button>)}
        </div>}
      </div>
      {!compact && <figure className="min-w-0">
        <img className="aspect-[2] w-full rounded-sm object-cover md:aspect-[1.26]" src={coverPhoto} alt="The gardens and stone foundations inside Shaniwar Wada, Pune" />
        <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-1"><span className="font-serif italic">Shaniwar Wada, Pune</span><a className="text-xs text-[#b7c3bc]" href="https://commons.wikimedia.org/wiki/File:Shaniwar_Wada_Pune.jpg" target="_blank" rel="noreferrer"></a></figcaption>
      </figure>}
    </div>
  );
}
