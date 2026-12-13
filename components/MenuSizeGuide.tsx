const SIZES = [
  { label: "Portion", note: "Single serving", w: 56, h: 30 },
  { label: "2L", note: "Party tray", w: 84, h: 44 },
  { label: "3L", note: "Party tray", w: 104, h: 54 },
  { label: "4L", note: "Party tray", w: 124, h: 64 },
];

export function MenuSizeGuide() {
  const baseline = 190;
  let x = 28;
  const items = SIZES.map((s) => {
    const item = { ...s, x };
    x += s.w + 30;
    return item;
  });

  return (
    <figure className="rounded-2xl border border-white/15 bg-white/5 p-5 md:p-6">
      <figcaption className="text-sm font-medium text-brand-100">Pick your size</figcaption>
      <svg viewBox="0 0 440 250" role="img" aria-labelledby="size-guide-title size-guide-desc" className="mt-3 h-auto w-full">
        <title id="size-guide-title">Portion and party tray sizes</title>
        <desc id="size-guide-desc">
          Bowls drawn to relative size: a single portion, then 2L, 3L and 4L party trays. Orders need at least 48 hours notice.
        </desc>

        <line x1="16" x2="424" y1={baseline} y2={baseline} stroke="#8fd35f" strokeOpacity=".35" strokeDasharray="3 6" />

        {items.map((s) => {
          const top = baseline - s.h;
          return (
            <g key={s.label}>
              <path
                d={`M${s.x} ${top} h${s.w} a0 0 0 0 1 0 0 c0 ${s.h * 0.85} -${s.w * 0.2} ${s.h} -${s.w * 0.5} ${s.h} s-${s.w * 0.5} -${s.h * 0.15} -${s.w * 0.5} -${s.h} z`}
                fill="#ffd20a"
                fillOpacity={s.label === "Portion" ? 0.55 : 0.9}
              />
              <rect x={s.x - 3} y={top - 5} width={s.w + 6} height="7" rx="3.5" fill="#e4f5d8" />
              <text x={s.x + s.w / 2} y={baseline + 26} textAnchor="middle" fontSize="15" fontWeight="600" fill="#ffffff">
                {s.label}
              </text>
              <text x={s.x + s.w / 2} y={baseline + 44} textAnchor="middle" fontSize="11.5" fill="#c3e6aa">
                {s.note}
              </text>
            </g>
          );
        })}

        <g transform="translate(330 22)">
          <circle cx="18" cy="18" r="16" fill="none" stroke="#ffd20a" strokeWidth="2" />
          <path d="M18 8v10l7 4" fill="none" stroke="#ffd20a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="44" y="16" fontSize="13" fontWeight="600" fill="#ffffff">48 hours</text>
          <text x="44" y="33" fontSize="11.5" fill="#c3e6aa">order ahead</text>
        </g>
      </svg>
    </figure>
  );
}
