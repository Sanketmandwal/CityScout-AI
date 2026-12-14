import { AlertCircle, CheckCircle2 } from "lucide-react";

export default function ActivityTab({ logs, steps }) {
  return (
    <div className="p-4 sm:p-7">
      <h3 className="mb-6 text-lg font-medium">Agent execution timeline</h3>

      <div>
        {logs.map(
          (log, index) => (
            <div
              className="relative flex gap-4 pb-6 not-last:before:absolute not-last:before:top-9 not-last:before:bottom-0 not-last:before:left-[18px] not-last:before:w-px not-last:before:bg-[#3d4c46]"
              key={index}
            >
              <div className={
                `grid size-9 shrink-0 place-items-center rounded-full ${
                  log.status === "success"
                    ? "bg-emerald-950 text-emerald-300"
                    : "bg-rose-950 text-rose-300"
                }`
              }>
                {log.status === "success"
                  ? <CheckCircle2 size={19} />
                  : <AlertCircle size={19} />}
              </div>

              <div className="min-w-0 flex-1 pt-1 [&_small]:text-xs [&_small]:tracking-wide [&_small]:text-slate-400 [&_h4]:my-1.5 [&_p]:text-sm [&_p]:wrap-anywhere [&_p]:text-slate-300">
                <small>
                  STEP {log.step}
                </small>

                <h4>
                  {log.tool === "web_search"
                    ? "Web search"
                    : log.tool === "find_locations" ? "Location lookup" : log.tool}
                </h4>

                <p>{log.query || log.error}</p>

                {log.status === "success" && (
                  <span className="text-xs text-[#c6e6ae]">
                    {log.results} results returned
                  </span>
                )}
              </div>
            </div>
          )
        )}

        <div className="relative flex gap-4 pb-6 not-last:before:absolute not-last:before:top-9 not-last:before:bottom-0 not-last:before:left-[18px] not-last:before:w-px not-last:before:bg-[#3d4c46]">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-950 text-emerald-300">
            <CheckCircle2 size={19} />
          </div>

          <div className="min-w-0 flex-1 pt-1 [&_small]:text-xs [&_small]:tracking-wide [&_small]:text-slate-400 [&_h4]:my-1.5 [&_p]:text-sm [&_p]:wrap-anywhere [&_p]:text-slate-300">
            <small>COMPLETED</small>
            <h4>Final report generated</h4>
            <p>
              {steps} agent steps completed.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
