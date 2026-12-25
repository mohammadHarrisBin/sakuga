import { dayKey, formatDayShort, totalViews, viewBarPercents, type DailyViewPoint } from "@/lib/analytics";

/** Small CSS bar chart for the last 14 days of views. No chart library needed. */
export default function ViewsChart({ series }: { series: DailyViewPoint[] }) {
  const percents = viewBarPercents(series);
  const total = totalViews(series);
  const max = Math.max(0, ...series.map((point) => point.views));
  const peakIndex = series.reduce((best, point, index) => (point.views > series[best].views ? index : best), 0);
  const peak = max > 0 ? series[peakIndex] : null;
  const first = series[0];
  const middle = series[Math.floor((series.length - 1) / 2)];
  const last = series[series.length - 1];
  const summary = `Bar chart of daily views for the last ${series.length} days. Total ${total.toLocaleString("en-US")} views. ${
    peak ? `Busiest day: ${formatDayShort(peak.day)} with ${peak.views.toLocaleString("en-US")} views.` : "No views yet."
  }`;

  return (
    <section className="card self-start p-5 sm:p-6" aria-labelledby="views-chart-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow mb-1">Last 14 days</p>
          <h2 id="views-chart-heading" className="text-base font-extrabold text-white sm:text-lg">
            Views by day
          </h2>
        </div>
        <div className="text-right">
          <p className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">{total.toLocaleString("en-US")}</p>
          <p className="mt-0.5 text-[11px] text-white/40">views in this window</p>
        </div>
      </div>

      <div role="img" aria-label={summary} className="mt-6 flex h-40 items-end gap-1 sm:gap-1.5" data-testid="views-chart">
        {series.map((point, index) => (
          <div
            key={point.day}
            title={`${formatDayShort(point.day)}: ${point.views.toLocaleString("en-US")} views`}
            className="flex h-full min-w-0 flex-1 flex-col justify-end"
          >
            <div
              aria-hidden="true"
              className={`w-full rounded-t-[4px] transition-[height] duration-500 ${
                point.views <= 0
                  ? "bg-white/[0.07]"
                  : index === peakIndex
                    ? "bg-gradient-to-t from-fuchsia-500 to-fuchsia-300"
                    : "bg-gradient-to-t from-violet-600/70 to-violet-300/80"
              }`}
              style={{ height: point.views > 0 ? `${Math.max(percents[index], 4)}%` : "2px" }}
            />
          </div>
        ))}
      </div>

      <div className="mt-2 flex justify-between text-[10px] font-semibold text-white/35">
        <span>{first ? formatDayShort(first.day) : ""}</span>
        <span className="hidden sm:inline">{middle ? formatDayShort(middle.day) : ""}</span>
        <span>
          {last ? formatDayShort(last.day) : ""}
          {last && last.day === dayKey() ? " · Today" : ""}
        </span>
      </div>

      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-3.5 text-[11px] text-white/45">
        <span>
          Peak day:{" "}
          <strong className="font-bold text-white/75">
            {peak ? `${formatDayShort(peak.day)} · ${peak.views.toLocaleString("en-US")} views` : "No views yet"}
          </strong>
        </span>
        <span>Days shown: {series.length}</span>
      </p>
    </section>
  );
}
