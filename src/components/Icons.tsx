// ვიზუალური ელემენტები: ზრდის ხე, დღის რგოლი, ენერგია, კვირის ზოლი და მარტივი ხაზოვანი ხატულები
type P = { size?: number };
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const LeafMark = ({ size = 30 }: P) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="15" fill="#ffb547" />
    <path d="M12 7h8M16 7v2M11 9h10l1.4 3.5v9a3 3 0 0 1-3 3h-6.8a3 3 0 0 1-3-3v-9z" fill="#2a1d3d" />
    <path d="M16 13.5c2 2 2 4.4 0 6.5-2-2.1-2-4.5 0-6.5z" fill="#ffcf85" />
  </svg>);

export const LeafIcon = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M12 3v2M8 5h8l1 3v9a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V8z" fill="#ffb547" /><path d="M12 10c1.5 1.6 1.5 3.4 0 5-1.5-1.6-1.5-3.4 0-5z" fill="#2a1d3d" /></svg>);
export const DaysIcon = ({ size = 18 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3" {...line} /><path d="M3.5 10h17M8 3v4M16 3v4" {...line} /><circle cx="12" cy="15" r="1.8" fill="currentColor" /></svg>);

export function Energy({ n, max = 5 }: { n: number; max?: number }) {
  return <span className="energy" role="img" aria-label={`ენერგია: ${n} ${max}-დან`}>
    {Array.from({ length: max }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}
  </span>;
}

export function Ring({ pct, size = 112, children }: { pct: number; size?: number; children?: React.ReactNode }) {
  const r = 44, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
  return <div className="ring" style={{ width: size, height: size }}>
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--track)" strokeWidth="8" />
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--sea)" strokeWidth="8" strokeLinecap="round"
        strokeDasharray={`${c * p} ${c}`} transform="rotate(-90 50 50)" />
    </svg>
    <div className="ring-in">{children}</div>
  </div>;
}

// ბოლო შვიდი დღე: შევსებულია, თუ დღე ზედიზედ სერიის ნაწილია
export function WeekStrip({ streak, last }: { streak: number; last: string }) {
  const names = ['კვირა', 'ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი'];
  const today = new Date(); const lastD = last ? new Date(last + 'T12:00:00') : null;
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(today.getDate() - 6 + i); return d; });
  const active = (d: Date) => {
    if (!lastD || !streak) return false;
    const diff = Math.round((lastD.getTime() - new Date(d.toDateString() + ' 12:00').getTime()) / 864e5);
    return diff >= 0 && diff < streak;
  };
  return <div className="week" aria-label={`ზედიზედ ${streak} დღე`}>{days.map((d, i) =>
    <div key={i} className={'wd' + (active(d) ? ' on' : '') + (i === 6 ? ' today' : '')} title={names[d.getDay()]}><i /><span>{d.getDate()}</span></div>)}</div>;
}

// ზრდის ხე: ყოველი დასრულებული გაკვეთილი ერთი ფოთოლია
const LEAVES: [number, number, number][] = (() => {
  const out: [number, number, number][] = []; let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 60; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
    out.push([120 + Math.cos(a) * r * 92, 78 + Math.sin(a) * r * 58, Math.round(rnd() * 360)]);
  }
  return out.sort((p, q) => q[1] - p[1]);
})();
export function Tree({ done, size = 240 }: { done: number; size?: number }) {
  const shown = Math.min(done, LEAVES.length);
  return <svg className="tree" viewBox="0 0 240 200" width={size} height={size * 200 / 240} role="img" aria-label={`ზრდის ხე: ${done} ფოთოლი`}>
    <ellipse cx="120" cy="190" rx="70" ry="6" fill="var(--track)" />
    <path d="M118 190c2-30 0-58-4-86M120 150c-16-14-34-22-56-26M118 126c18-12 34-30 42-52M116 110c-10-18-24-30-40-38M121 96c4-20 14-38 26-50"
      fill="none" stroke="var(--bark)" strokeWidth="5" strokeLinecap="round" />
    <path d="M114 190c3-34 2-60-2-90l8 0c4 30 6 58 4 90z" fill="var(--bark)" />
    {LEAVES.map(([x, y, rot], i) => <path key={i} d="M0 0c4-7 12-9 16-8-1 6-7 12-16 8z"
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot})`}
      fill={i < shown ? (i % 3 === 0 ? 'var(--leaf-l)' : 'var(--leaf)') : 'none'}
      stroke={i < shown ? 'none' : 'var(--track)'} strokeWidth="1" />)}
  </svg>;
}

export const Close = ({ size = 22 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" {...line} strokeWidth={2} /></svg>);
export const Arrow = ({ size = 18 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" {...line} strokeWidth={2} /></svg>);
export const CheckSm = ({ size = 16 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" {...line} strokeWidth={2.4} /></svg>);
export const LockSm = ({ size = 16 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="11" width="13" height="9" rx="2" {...line} /><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" {...line} /></svg>);
export const ClockSm = ({ size = 16 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" {...line} /><path d="M12 7.5V12l3 2" {...line} /></svg>);
export const PlaySm = ({ size = 16 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg>);
export const HomeIcon = () => (<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-6.5 8 6.5V20h-5v-5H9v5H4z" {...line} /></svg>);
export const BookIcon = () => (<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z" {...line} /><path d="M9 9h5M9 12.5h5" {...line} /></svg>);
export const UserIcon = () => (<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8" {...line} /><path d="M5 20c1.2-3.8 3.8-5.3 7-5.3s5.8 1.5 7 5.3" {...line} /></svg>);
export const Milestone = ({ on }: { on: boolean }) => (<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill={on ? 'var(--sea)' : 'none'} stroke={on ? 'none' : 'var(--line)'} strokeWidth="2" /><path d="M13 24c0-7 4-11 13-11 0 8-4 12-11 12" fill={on ? 'var(--leaf-l)' : 'var(--track)'} /></svg>);

// სკოლის შენობა ღამით: ყოველი სართული ერთი სფეროა, ფანჯრები გავლილი გაკვეთილების წილით ინთება
export function School({ floors, size = 300, hi }: { floors: { id: string; color: string; pct: number; title: string }[]; size?: number; hi?: string }) {
  const W = 8, fh = 26, top = 70, n = floors.length, H = top + n * fh + 46;
  return <svg className="school" width={size} height={size * H / 300} viewBox={`0 0 300 ${H}`} role="img"
    aria-label={'სკოლის შენობა: ' + floors.map(f => `${f.title} ${Math.round(f.pct * 100)} პროცენტი`).join(', ')}>
    <circle cx="250" cy="28" r="14" fill="#ffe7b8" opacity=".9" /><circle cx="256" cy="24" r="12" fill="#1d1530" />
    <path d="M40 70 150 22 260 70z" fill="#3a2952" stroke="#4e3a68" strokeWidth="2" />
    <rect x="135" y="34" width="30" height="22" rx="4" fill="#2a1d3d" /><path d="M144 52v-8a6 6 0 0 1 12 0v8z" fill="#ffb547" />
    <rect x="40" y={top} width="220" height={n * fh + 10} fill="#2f2245" stroke="#4e3a68" strokeWidth="2" />
    {floors.map((f, r) => {
      const y = top + (n - 1 - r) * fh + 8, lit = Math.round(f.pct * W);
      return <g key={f.id}>
        <rect x="46" y={y + 5} width="5" height="12" rx="2" fill={f.color} />
        {Array.from({ length: W }, (_, c) => {
          const on = c < lit, isNew = hi === f.id && c === lit - 1;
          return <rect key={c} className={on ? 'win on' + (isNew ? ' new' : '') : 'win'} x={58 + c * 24.5} y={y + 4} width="16" height="14" rx="2"
            fill={on ? '#ffcf85' : '#3d2b4a'} />;
        })}
      </g>;
    })}
    <rect x="132" y={top + n * fh + 10 - 30} width="36" height="30" rx="4" fill="#1d1530" stroke="#4e3a68" strokeWidth="2" />
    <circle cx="150" cy={top + n * fh - 26} r="4" fill="#ffb547" className="win on" />
    <rect x="20" y={top + n * fh + 10} width="260" height="6" rx="3" fill="#3a2952" />
  </svg>;
}
