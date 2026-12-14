import { ExternalLink } from "lucide-react";

export default function SourcesTab({ sources }) {
  return (
    <div className="p-4 sm:p-7">
      <h3 className="text-lg font-medium">Retrieved research sources</h3>

      <p className="my-4 text-sm leading-relaxed text-slate-300">
        Sources retrieved by the agent.
        Individual claims may require
        further verification.
      </p>

      <div className="flex flex-col gap-2.5">
        {sources.map(
          (source, index) => {
            let domain;

            try {
              const url = new URL(source.url);

              if (!["https:", "http:"]
                .includes(url.protocol)) {
                return null;
              }

              domain = url.hostname;
            } catch {
              return null;
            }

            return (
              <a
                className="flex items-center gap-3.5 rounded-lg border border-[#3d4c46] bg-slate-900 p-4 hover:border-[#c6e6ae]"
                key={source.url}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className="grid size-8 shrink-0 place-items-center rounded-md bg-emerald-950 text-xs text-emerald-200">
                  {index + 1}
                </div>

                <div className="min-w-0 flex-1 wrap-anywhere [&_h4]:text-sm [&_p]:mt-1 [&_p]:text-xs [&_p]:text-slate-400">
                  <h4>{source.title}</h4>
                  <p>{domain}</p>
                </div>

                <ExternalLink size={17} />
              </a>
            );
          }
        )}
      </div>
    </div>
  );
}
