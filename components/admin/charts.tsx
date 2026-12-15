import type { Count } from "@/lib/analytics";

const PALETTE = ["#166534", "#f5c518", "#0ea5e9", "#e0482f", "#a855f7", "#14b8a6", "#f97316", "#64748b"];

const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function smooth(points: [number, number][]) {
  if (points.length < 2) return "";
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

export function AreaChart({ data }: { data: { date: string; views: number; visitors: number }[] }) {
  const W = 640, H = 330, padL = 36, padR = 12, padT = 16, padB = 28;
  const max = Math.max(4, ...data.map((d) => d.views));
  const niceMax = Math.ceil(max / 4) * 4;
  const x = (i: number) => padL + (data.length === 1 ? 0 : (i / (data.length - 1)) * (W - padL - padR));
  const y = (v: number) => padT + (1 - v / niceMax) * (H - padT - padB);
  const views = data.map((d, i) => [x(i), y(d.views)] as [number, number]);
  const visitors = data.map((d, i) => [x(i), y(d.visitors)] as [number, number]);
  const area = (pts: [number, number][]) => `${smooth(pts)} L${pts[pts.length - 1][0]},${H - padB} L${pts[0][0]},${H - padB} Z`;
  const step = Math.ceil(data.length / 7);
  const last = data.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Daily visitors and page views">
      <defs>
        <linearGradient id="gViews" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f5c518" stopOpacity="0.55" /><stop offset="1" stopColor="#f5c518" stopOpacity="0" /></linearGradient>
        <linearGradient id="gVisitors" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#166534" stopOpacity="0.5" /><stop offset="1" stopColor="#166534" stopOpacity="0" /></linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => {
        const v = (niceMax / 4) * i;
        return (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="#e5e7eb" strokeDasharray={i === 0 ? undefined : "3 5"} />
            <text x={padL - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#737373">{Math.round(v)}</text>
          </g>
        );
      })}
      <path d={area(views)} fill="url(#gViews)" />
      <path d={smooth(views)} fill="none" stroke="#d4a40a" strokeWidth="2.5" strokeLinecap="round" />
      <path d={area(visitors)} fill="url(#gVisitors)" />
      <path d={smooth(visitors)} fill="none" stroke="#166534" strokeWidth="3" strokeLinecap="round" />
      {data.map((d, i) => (i % step === 0 || i === last ? (
        <text key={d.date} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} fontSize="11" fill="#737373">{shortDate(d.date)}</text>
      ) : null))}
      {data.map((d, i) => (
        <g key={d.date}>
          <rect x={x(i) - (W - padL - padR) / data.length / 2} y={padT} width={(W - padL - padR) / data.length} height={H - padT - padB} fill="transparent">
            <title>{`${shortDate(d.date)}: ${d.visitors} visitors, ${d.views} page views`}</title>
          </rect>
        </g>
      ))}
      <circle cx={x(last)} cy={y(data[last].visitors)} r="5" fill="#166534" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

export function Sparkline({ values, stroke = "#f5c518" }: { values: number[]; stroke?: string }) {
  const W = 120, H = 36;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * W, H - 3 - (v / max) * (H - 8)] as [number, number]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-9 w-full" aria-hidden>
      <path d={smooth(pts)} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function Heatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat());
  const hours = [0, 3, 6, 9, 12, 15, 18, 21];
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[440px]">
        <div className="ml-10 grid grid-cols-24 gap-[3px] text-[10px] text-neutral-500" style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}>
          {Array.from({ length: 24 }, (_, h) => <span key={h}>{hours.includes(h) ? `${String(h).padStart(2, "0")}` : ""}</span>)}
        </div>
        {ORDER.map((dow) => (
          <div key={dow} className="mt-[3px] flex items-center gap-2">
            <span className="w-8 text-xs text-neutral-500">{DAYS[dow]}</span>
            <div className="grid flex-1 gap-[3px]" style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}>
              {grid[dow].map((n, h) => (
                <span
                  key={h}
                  title={`${DAYS[dow]} ${String(h).padStart(2, "0")}:00 · ${n} ${n === 1 ? "view" : "views"}`}
                  className="aspect-square rounded-[4px]"
                  style={{ background: n === 0 ? "#f3f4f6" : `rgba(22,101,52,${0.18 + (n / max) * 0.82})` }}
                />
              ))}
            </div>
          </div>
        ))}
        <p className="mt-3 ml-10 text-[11px] text-neutral-500">Hours are UK time. Darker squares are busier.</p>
      </div>
    </div>
  );
}

export function Donut({ items, centre }: { items: Count[]; centre: string }) {
  const total = items.reduce((a, i) => a + i.value, 0);
  const R = 52, C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label={`${centre} split`}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#f3f4f6" strokeWidth="18" />
        {total > 0 && items.map((it, i) => {
          const len = (it.value / total) * C;
          const el = <circle key={it.label} cx="70" cy="70" r={R} fill="none" stroke={PALETTE[i % PALETTE.length]} strokeWidth="18" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-offset} />;
          offset += len;
          return el;
        })}
        <text x="70" y="70" transform="rotate(90 70 70)" textAnchor="middle" dominantBaseline="central" fontSize="22" fontWeight="600" fill="#171717">{total}</text>
      </svg>
      <ul className="min-w-32 flex-1 space-y-2 text-sm">
        {items.map((it, i) => (
          <li key={it.label} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="flex-1">{it.label}</span>
            <span className="tabular-nums text-neutral-500">{total ? Math.round((it.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Bars({ items, color = "#166534", format }: { items: Count[]; color?: string; format?: (label: string) => React.ReactNode }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.label}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate">{format ? format(it.label) : it.label}</span>
            <span className="tabular-nums text-neutral-500">{it.value}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-neutral-100">
            <div className="h-2 rounded-full" style={{ width: `${(it.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Journey steps as centred bars that narrow stage by stage, with the drop-off between them. */
export function Funnel({ steps }: { steps: Count[] }) {
  const top = Math.max(1, ...steps.map((s) => s.value));
  return (
    <ol className="space-y-1">
      {steps.map((s, i) => {
        const prev = steps[i - 1];
        const keep = prev && prev.value > 0 ? Math.round((s.value / prev.value) * 100) : null;
        return (
          <li key={s.label}>
            {keep !== null && keep <= 100 && <p className="py-1 text-center text-[11px] text-neutral-500">{keep}% carry on ↓</p>}
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-neutral-800">{s.label}</span>
              <span className="tabular-nums font-semibold text-neutral-900">{s.value}</span>
            </div>
            <div className="mt-1 flex justify-center rounded-full bg-neutral-100">
              <div className="h-3 rounded-full" style={{ width: `${Math.max(3, (s.value / top) * 100)}%`, background: PALETTE[0], opacity: 1 - i * 0.15 }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function flag(code: string) {
  if (!/^[A-Za-z]{2}$/.test(code)) return "🌍";
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));
}

export function countryName(code: string) {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}
