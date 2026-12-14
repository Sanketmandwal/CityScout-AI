import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Copy, Download } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function ReportTab({ result, query, onError }) {
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(
        result.answer
      );

      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      onError("Unable to copy the report.");
    }
  }

  function downloadReport() {
    const sources = (result.sources || [])
      .map(source =>
        `- ${source.title}: ${source.url}`
      )
      .join("\n");

    const content = `# CityScout AI Research Report

Query: ${result.query || query}

${result.answer}

## Retrieved Sources

${sources}
`;

    const blob = new Blob(
      [content],
      { type: "text/markdown;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "cityscout-report.md";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="p-4 sm:p-7">

      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-lg font-medium">Research findings</h3>

        <div className="flex gap-2">
          <button
            className="grid place-items-center rounded-md border border-[#3d4c46] bg-slate-800 p-2.5 text-slate-300 hover:text-emerald-300"
            onClick={copyReport}
            title="Copy report"
            aria-label="Copy report"
          >
            {copied
              ? <CheckCircle2 size={18} />
              : <Copy size={18} />}
          </button>

          <button
            className="grid place-items-center rounded-md border border-[#3d4c46] bg-slate-800 p-2.5 text-slate-300 hover:text-emerald-300"
            onClick={downloadReport}
            title="Download report"
            aria-label="Download report"
          >
            <Download size={18} />
          </button>
        </div>
      </div>

      <article className="space-y-3 overflow-x-auto text-sm leading-relaxed wrap-anywhere text-slate-300 [&_:is(h1,h2,h3,h4)]:mt-6 [&_:is(h1,h2,h3,h4)]:text-lg [&_:is(h1,h2,h3,h4,strong)]:font-semibold [&_:is(h1,h2,h3,h4,strong)]:text-stone-100 [&_a]:text-emerald-300 [&_a]:hover:underline [&_ul]:list-disc [&_ol]:list-decimal [&_:is(ul,ol)]:pl-6 [&_table]:w-full [&_:is(td,th)]:border [&_:is(td,th)]:border-slate-600 [&_:is(td,th)]:p-2 [&_th]:text-left">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          urlTransform={url => result.sources.some(source => source.url === url) ? url : undefined}
          components={{
            a: ({ node: _node, ...props }) => (
              <a
                {...props}
                target="_blank"
                rel="noopener noreferrer"
              />
            )
          }}
        >
          {result.answer}
        </ReactMarkdown>
      </article>
    </div>
  );
}
