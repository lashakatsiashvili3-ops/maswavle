import { useEffect, useMemo, useState } from 'react';
import type { AppState, LessonRef, Module } from '../types';
import { hasContent, isOpen, LESSONS, readyCount, totalCount, tracksFor } from '../catalog';
import type { Track } from '../catalog';
import { buildPath, expOf, rated, story } from '../path';
import type { Chapter } from '../path';
import type { Sim } from '../content/sims';
import type { PathItem } from '../path';
import { questView, GIFT, levelOf, balance, COST, spend } from '../fun';
import { sfx } from '../sound';
import type { Quest } from '../fun';
import { Arrow, CheckSm, ClockSm, Close, LockSm, PlaySm } from './Icons';

interface Props { state: AppState; subjectId: string | null; setSubject: (id: string) => void; openLesson: (m: Module, l: LessonRef) => void; practice: () => void; quick: () => void; openGift: () => void; openSim: (s: Sim, color: string) => void; update: (f: (s: AppState) => AppState) => void; toast: (m: string) => void; goProfile: () => void }
const mins = (id: string) => { const n = LESSONS[id]?.ex.length ?? 5; return Math.max(4, Math.round(n * 1.4)); };

type Stop = { kind: 'lesson'; it: PathItem; done: boolean } | { kind: 'sim'; ch: Chapter; done: boolean };

// გზის თანმიმდევრობა: ყოველი სამი გაკვეთილის შემდეგ სასწავლო წლის მომდევნო თავის სიმულაცია
function stopsOf(path: PathItem[], chapters: Chapter[], st: AppState): Stop[] {
  const out: Stop[] = []; let k = 0;
  path.forEach((it, i) => {
    out.push({ kind: 'lesson', it, done: !!st.done[it.id] });
    if ((i + 1) % 3 === 0 && k < chapters.length) { out.push({ kind: 'sim', ch: chapters[k], done: chapters[k].done }); k++; }
  });
  while (k < chapters.length) { out.push({ kind: 'sim', ch: chapters[k], done: chapters[k].done }); k++; }
  return out;
}

export default function PathView({ state, openLesson, practice, quick, openGift, openSim, update, toast, goProfile }: Props) {
  const p = state.profile!;
  const path = useMemo(() => buildPath(p), [p]);
  const chapters = story(p, state);
  const stops = stopsOf(path, chapters, state);
  const ci = stops.findIndex(x => !x.done);
  const cur = ci >= 0 ? stops[ci] : null;
  const doneIn = path.filter(i => state.done[i.id]).length;
  const chap = chapters.find(c => !c.done);
  const [all, setAll] = useState(false);
  const go = (x: Stop) => {
    if (x.kind === 'lesson') { hasContent(x.it.id) ? openLesson(x.it.m, x.it.l) : toast('ეს გაკვეთილი მზადდება'); }
    else openChapter(x.ch);
  };
  // თავის გახსნა: ღიაა — იწყება; მზადაა — შუქით ინთება; სხვა შემთხვევაში წინა თავი უნდა დასრულდეს
  const openChapter = (c: Chapter) => {
    if (c.open) { openSim(c.sim, c.area.color); return; }
    if (!c.ready) { toast('ეს თავი წინა თავის დასრულების შემდეგ გაიხსნება'); return; }
    const bal = balance(state);
    if (bal < COST.chapter) { toast(`ფარნის ასანთებად საჭიროა ${COST.chapter} შუქი. ახლა გაქვს ${bal}.`); return; }
    sfx.gift(); update(s => ({ ...spend(s, COST.chapter), story: { ...(s.story || {}), [c.sim.id]: 1 } }));
    toast(`ფარანი აინთო: თავი ${c.n} გაიხსნა`);
    openSim(c.sim, c.area.color);
  };
  const goalPct = Math.min(1, state.tXp / Math.max(1, p.goal));
  const doneSims = chapters.filter(c => c.done).length;
  const curTitle = !cur ? 'მთელი გზა გავლილია' : cur.kind === 'sim' ? cur.ch.sim.title : cur.it.l.title;
  const curMeta = !cur ? null : cur.kind === 'sim' ? <><StarIco s={13} /> სცენა · თავი {cur.ch.n}</> : <><ClockSm /> {mins(cur.it.id)} წუთი</>;

  return <div className="home">
    <section className="ph">
      {chap && <span className="ph-chip"><StarIco s={12} /> თავი {chap.n} · {chap.title.split(':')[0]}</span>}
      <h1>{expOf(p).path}</h1>
      <LevelLine xp={state.xp} />
      {!rated(p) && <button className="ph-note" onClick={goProfile}><Spark /> შეაფასე საკუთარი კომპეტენცია <Arrow /></button>}
    </section>

    <NightPath stops={stops} ci={ci} go={go} />

    <section className="sheet">
      <div className="sh-talk"><Mentor /><div className="sh-bub"><b>{!cur ? 'ყოჩაღ!' : cur.kind === 'sim' ? 'შემდეგი სცენა' : 'შემდეგი გაჩერება'}</b><p>{curTitle}</p>{curMeta && <span className="sh-meta">{curMeta}</span>}</div></div>
      {cur ? <button className="btn wide" onClick={() => go(cur)}>{cur.kind === 'sim' ? 'სცენის დაწყება' : 'გზის გაგრძელება'} <Arrow /></button>
        : <button className="btn wide" onClick={quick}>სწრაფი რაუნდი <Arrow /></button>}
      <div className="sh-stats">
        <div className="sh-st" aria-label={`დღის მიზანი: ${state.tXp} / ${p.goal} შუქი`}><Ring v={goalPct} c="#e39a2d"><Sun /></Ring><span><b>{state.tXp} / {p.goal}</b><small>დღის მიზანი</small></span></div>
        <div className="sh-st" aria-label={`გზა: ${doneIn} / ${path.length} გაკვეთილი`}><Ring v={path.length ? doneIn / path.length : 0} c="#8f5f9e"><Flag /></Ring><span><b>{doneIn} / {path.length}</b><small>გაკვეთილი</small></span></div>
      </div>
      <div className="sh-acts"><button onClick={practice}><RepeatIco /> ვარჯიში</button><button onClick={quick}><BoltIco /> სწრაფი რაუნდი</button></div>
    </section>

    <Quests state={state} openGift={openGift} />

    <div className="allhead"><h2 className="sec">კლასის სიმულაციები</h2><span className="mut small">{doneSims} / {chapters.length}</span></div>
    <div className="sims" role="list">{chapters.map(c => <button role="listitem" key={c.sim.id} className={'simcard' + (c.done ? ' done' : c.open ? ' open' : c.ready ? ' ready' : ' soon')} style={{ ['--ac' as string]: c.area.color }} onClick={() => openChapter(c)} aria-label={`თავი ${c.n}: ${c.sim.title}`}>
      <span className="sc-art"><Scene n={c.n} /><span className="sc-n">{c.n}</span>
        <em className="sc-st">{c.done ? <span className="sc-stars">{'★'.repeat(stars(state.sims![c.sim.id].score))}</span> : c.open ? 'ახალი' : c.ready ? <><Spark /> {COST.chapter}</> : <LockSm />}</em></span>
      <span className="sc-t">{c.sim.title}</span>
    </button>)}</div>

    <div className="allhead"><h2 className="sec">ყველა გაკვეთილი</h2><button className="btn quiet sm" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'დამალვა' : 'ჩვენება'}</button></div>
    {all && <AllLessons state={state} openLesson={openLesson} toast={toast} />}
  </div>;
}

// პატარა ვიზუალური ელემენტები
const Ring = ({ v, c, children }: { v: number; c: string; children: React.ReactNode }) => {
  const r = 19, L = 2 * Math.PI * r;
  return <span className="rg"><svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r={r} fill="none" stroke="#eadccd" strokeWidth="5" /><circle cx="23" cy="23" r={r} fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${L * v} ${L}`} transform="rotate(-90 23 23)" /></svg><span>{children}</span></span>;
};
const Sun = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
const Flag = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>;
const RepeatIco = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" /></svg>;
const BoltIco = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>;
const Spark = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" /></svg>;
// სიმულაციის სცენა: დაფა, მასწავლებელი და მერხები (ვარიაცია თავის ნომრით)
function Scene({ n }: { n: number }) {
  const v = n % 4;
  return <svg className="scene" viewBox="0 0 120 72" aria-hidden="true">
    <rect x="14" y="8" width="58" height="30" rx="3" fill="rgba(22,35,58,.82)" />
    <path d={['M22 18h30M22 25h22', 'M22 30l10-10 8 6 12-12', 'M24 16h8v8h-8zM40 16h8v8h-8z', 'M22 22c6-8 14 8 22 0s14 8 22 0'][v]} stroke="#ffcf85" strokeWidth="2" fill="none" strokeLinecap="round" />
    <circle cx="90" cy="22" r="7" fill="#ffe0c2" /><path d="M80 46c1-9 5-14 10-14s9 5 10 14z" fill="#2a1d3d" />
    {[0, 1, 2].map(i => <g key={i}><circle cx={26 + i * 30} cy="52" r="5" fill="rgba(255,255,255,.85)" /><rect x={16 + i * 30} y="60" width="20" height="6" rx="2" fill="rgba(22,35,58,.55)" /></g>)}
  </svg>;
}

// ღამის ბილიკი: ორი გავლილი გაჩერება, მიმდინარე ფარანი და ოთხი მომდევნო.
// წარწერა მხოლოდ მიმდინარე გაჩერებას აქვს; დანარჩენზე შეხებით პატარა ბარათი იხსნება.
function NightPath({ stops, ci, go }: { stops: Stop[]; ci: number; go: (x: Stop) => void }) {
  const c = ci < 0 ? stops.length - 1 : ci;
  const from = Math.max(0, c - 2), win = stops.slice(from, Math.min(stops.length, c + 5));
  const [pick, setPick] = useState<number | null>(null);
  const H = 84, n = win.length, h = n * H + 30;
  const pos = win.map((_, i) => ({ x: (from + i) % 2 ? 70 : 30, y: h - 40 - i * H }));
  const d = pos.map((q, i) => i === 0 ? `M ${q.x * 3.6} ${q.y}` : `C ${pos[i - 1].x * 3.6} ${pos[i - 1].y - H / 2}, ${q.x * 3.6} ${q.y + H / 2}, ${q.x * 3.6} ${q.y}`).join(' ');
  const doneUpto = win.findIndex(x => !x.done); const dk = doneUpto < 0 ? n - 1 : doneUpto;
  const dDone = pos.slice(0, dk + 1).map((q, i, a) => i === 0 ? `M ${q.x * 3.6} ${q.y}` : `C ${a[i - 1].x * 3.6} ${a[i - 1].y - H / 2}, ${q.x * 3.6} ${q.y + H / 2}, ${q.x * 3.6} ${q.y}`).join(' ');
  const starsBg = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ l: (i * 37) % 100, t: (i * 53) % 100, d: (i % 5) * .6 })), []);
  const info = (x: Stop) => {
    const title = x.kind === 'lesson' ? x.it.l.title : x.ch.sim.title;
    const kind = x.kind === 'lesson' ? x.it.area.title : `სიმულაცია · თავი ${x.ch.n}`;
    const color = x.kind === 'lesson' ? x.it.area.color : x.ch.area.color;
    return { title, kind, color };
  };
  return <section className="night" style={{ height: h }} aria-label="შენი გზა" onClick={e => { if (e.target === e.currentTarget) setPick(null); }}>
    {starsBg.map((s, i) => <i key={i} className="star" style={{ left: s.l + '%', top: s.t + '%', animationDelay: s.d + 's' }} aria-hidden="true" />)}
    <svg className="road" viewBox={`0 0 360 ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={d} fill="none" stroke="#4a3558" strokeWidth="22" strokeLinecap="round" />
      {dk > 0 && <path d={dDone} fill="none" stroke="#ffb547" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 10" />}
    </svg>
    {win.map((x, i) => {
      const q = pos[i], isCur = from + i === ci, st = x.done ? 'done' : isCur ? 'cur' : 'next';
      const lock = x.kind === 'sim' && !x.ch.open && !x.done;
      const inf = info(x);
      return <div key={i}>
        <button className={`nd ${st}${x.kind === 'sim' ? ' sim' : ''}${lock ? ' lock' : ''}`} style={{ left: q.x + '%', top: q.y, ...(st === 'next' && x.kind === 'lesson' ? { borderColor: inf.color } : {}) }}
          aria-label={`${inf.title} · ${x.done ? 'გავლილია' : isCur ? 'შენ აქ ხარ' : inf.kind}`} onClick={() => isCur ? go(x) : setPick(pick === i ? null : i)}>
          {x.done ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>
            : isCur ? (x.kind === 'sim' ? <StarIco s={26} /> : <Lantern />)
            : x.kind === 'sim' ? (lock ? <LockSm /> : <StarIco s={16} />) : <i className="dot" style={{ background: inf.color }} />}
        </button>
        {isCur && <span className={`nl cur ${q.x < 50 ? 'r' : 'l'}`} style={{ top: q.y, ...(q.x < 50 ? { left: 'calc(30% + 44px)' } : { right: 'calc(30% + 44px)' }) }}><b>შენ აქ ხარ</b>{inf.title}</span>}
        {pick === i && !isCur && <div className={`npop ${q.x < 50 ? 'r' : 'l'}`} style={{ top: q.y, ...(q.x < 50 ? { left: 'calc(30% + 30px)' } : { right: 'calc(30% + 30px)' }) }} role="dialog" aria-label={inf.title}>
          <span className="np-k"><i style={{ background: inf.color }} />{inf.kind}</span>
          <b>{inf.title}</b>
          <button className="btn sm" onClick={() => { setPick(null); go(x); }}>{x.done ? 'გამეორება' : lock ? 'როგორ გაიხსნება?' : 'დაწყება'}</button>
        </div>}
      </div>;
    })}
  </section>;
}
const Lantern = () => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M9 3h6M12 3v2M8 5h8l1 3v9a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V8z" /><path d="M12 10c1.5 1.6 1.5 3.4 0 5-1.5-1.6-1.5-3.4 0-5z" fill="currentColor" /></svg>;
const StarIco = ({ s }: { s: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" /></svg>;
export const Mentor = ({ size = 46 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ flex: 'none' }}><circle cx="20" cy="20" r="20" fill="#ffe0c2" /><circle cx="20" cy="17" r="8" fill="#d99a76" /><path d="M7 38c1.5-7.5 6.5-11 13-11s11.5 3.5 13 11" fill="#8f5f9e" /><path d="M11.5 15c1-7 16-8 17 0-3-3-14-3-17 0z" fill="#3b2433" /><circle cx="17" cy="17.5" r="1.2" fill="#2a1d3d" /><circle cx="23" cy="17.5" r="1.2" fill="#2a1d3d" /><path d="M17 21c2 1.4 4 1.4 6 0" stroke="#2a1d3d" strokeWidth="1.2" fill="none" strokeLinecap="round" /></svg>;

// ყველა მოდული: თავისუფალი არჩევანისთვის
function AllLessons({ state, openLesson, toast }: { state: AppState; openLesson: (m: Module, l: LessonRef) => void; toast: (m: string) => void }) {
  const p = state.profile!;
  const tracks = tracksFor(p, null);
  const [tab, setTab] = useState(tracks[0].id);
  const [open, setOpen] = useState<string | null>(null);
  const track: Track = tracks.find(t => t.id === tab) || tracks[0];
  const mod = open ? track.modules.find(m => m.id === open) : null;
  useEffect(() => { if (!mod) return; const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [mod]);
  return <>
    {tracks.length > 1 && <div className="seg" role="tablist" aria-label="ბილიკი">{tracks.map(t => <button key={t.id} role="tab" aria-selected={t.id === track.id} className={t.id === track.id ? 'on' : ''} onClick={() => { setTab(t.id); setOpen(null); }}>
      {t.label}<small>{readyCount(t.modules)}/{totalCount(t.modules)}</small></button>)}</div>}
    <div className="mods">{track.modules.map((m, mi) => {
      const rc = readyCount([m]), dn = m.lessons.filter(l => state.done[l.id]).length;
      return <button key={m.id} className={'mod' + (rc ? '' : ' soon')} onClick={() => setOpen(m.id)}>
        <span className="mod-n">მოდული {mi + 1}</span>
        <span className="mod-t">{m.title}</span>
        <span className="segs" aria-hidden="true">{m.lessons.map(l => <i key={l.id} className={state.done[l.id] ? 'd' : hasContent(l.id) ? 'r' : 's'} />)}</span>
        <span className="mod-f">{rc ? `${dn} / ${rc} გავლილია` : 'მზადდება'}{rc && rc < m.lessons.length ? ` · ${m.lessons.length - rc} მზადდება` : ''}</span>
      </button>;
    })}</div>
    {mod && <div className="drawer-bg" onClick={e => { if (e.target === e.currentTarget) setOpen(null); }}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={mod.title}>
        <div className="drawer-h"><div><p className="eyebrow">მოდული {track.modules.indexOf(mod) + 1}</p><h2>{mod.title}</h2>{mod.std && <p className="mut small">{mod.std}</p>}</div>
          <button className="icon-btn" aria-label="დახურვა" onClick={() => setOpen(null)} autoFocus><Close /></button></div>
        <ol className="lessons">{mod.lessons.map((l, i) => {
          const ready = hasContent(l.id), dn = !!state.done[l.id], op = isOpen(mod, l, { ...state, profile: { ...p, unlockAll: true } });
          const st = dn ? 'done' : !ready ? 'soon' : !op ? 'lock' : 'open';
          return <li key={l.id}><button className={'lrow ' + st} onClick={() => !ready ? toast('ეს გაკვეთილი მზადდება') : (setOpen(null), openLesson(mod, l))}>
            <span className="lnum">{dn ? <CheckSm /> : i + 1}</span>
            <span className="ltit">{l.title}</span>
            <span className="lst">{dn ? 'გავლილია' : !ready ? <><ClockSm /> მზადდება</> : !op ? <><LockSm /> დაკეტილია</> : <><PlaySm /> {mins(l.id)} წუთი</>}</span>
          </button></li>;
        })}</ol>
      </aside>
    </div>}
  </>;
}

const QI: Record<Quest['icon'], string> = {
  book: 'M4 19V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM8 7h6', bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2.5M9 2h6',
  star: 'M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z', repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
  class: 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6',
};
const QBG = ['#d9f2e6', '#fde7d4', '#dceafe'], QC = ['#4fb88d', '#f2a65a', '#6f9ce6'];

// დონე: სახელი, ზოლი და დარჩენილი შუქი
function LevelLine({ xp }: { xp: number }) {
  const L = levelOf(xp);
  return <div className="lvline" aria-label={L.to === null ? L.title + ' · უმაღლესი დონე' : `${L.title} · შემდეგ დონემდე ${L.left} შუქი`}>
    <span className="lv-b">{L.n}</span><b>{L.name}</b><div className="pbar" aria-hidden="true"><i style={{ width: L.pct * 100 + '%' }} /></div>
    <span className="lv-left" aria-hidden="true">{L.to === null ? '★' : <>+{L.left} <LanternSm /></>}</span></div>;
}
const LanternSm = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 2h6v2h1l1 4v10a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V8l1-4h1z" /></svg>;

// დღის სამი ამოცანა და საჩუქარი: სამი ფილა პროგრესის რგოლით
function Quests({ state, openGift }: { state: AppState; openGift: () => void }) {
  const qv = questView(state, true);
  return <section className="panel quests">
    <div className="pp-top"><b>დღის ამოცანები</b><span className="mut small">{qv.done} / 3</span></div>
    <div className="qtiles">{qv.list.map((q, k) => {
      const r = 20, L = 2 * Math.PI * r, v = Math.min(1, q.v / q.target);
      return <div className={'qtile' + (q.ok ? ' ok' : '')} key={q.id} aria-label={`${q.title}: ${q.v} / ${q.target}`}>
        <span className="qring"><svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r={r} fill={QBG[k]} stroke="rgba(255,255,255,.12)" strokeWidth="4" /><circle cx="26" cy="26" r={r} fill="none" stroke={QC[k]} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${L * v} ${L}`} transform="rotate(-90 26 26)" /></svg>
          <svg className="qic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16233a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={q.ok ? 'M5 13l4 4L19 7' : QI[q.icon]} /></svg></span>
        <span className="qt">{q.title}</span>
        <span className="qn">{q.v} / {q.target}</span>
      </div>;
    })}
      <button className={'qbox' + (qv.all && !qv.got ? ' on' : '') + (qv.got ? ' got' : '')} onClick={openGift} disabled={!qv.all || qv.got} aria-label={qv.got ? 'საჩუქარი გახსნილია' : qv.all ? `საჩუქრის გახსნა: ${GIFT} შუქი` : 'სამივე ამოცანის შესრულებაზე საჩუქარი გაიხსნება'}>
        <GiftIcon /><span>{qv.got ? 'საჩუქარი გახსნილია' : qv.all ? `საჩუქრის გახსნა · ${GIFT} შუქი` : `სამივეს შესრულებაზე · ${GIFT} შუქი`}</span></button>
    </div>
  </section>;
}
const GiftIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z" /></svg>;

const stars = (sc: number) => sc >= 8 ? 3 : sc >= 5 ? 2 : 1;

