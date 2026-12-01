import { useEffect, useMemo, useState } from 'react';
import type { AppState, LessonRef, Module } from '../types';
import { hasContent, isOpen, LESSONS, readyCount, totalCount, tracksFor } from '../catalog';
import type { Track } from '../catalog';
import { buildPath, expOf, LVL_NAMES, nextInPath, rated, story } from '../path';
import type { Chapter } from '../path';
import type { Sim } from '../content/sims';
import type { PathItem } from '../path';
import { questView, GIFT, levelOf } from '../fun';
import type { Quest } from '../fun';
import { Arrow, CheckSm, ClockSm, Close, LockSm, PlaySm, WeekStrip } from './Icons';

interface Props { state: AppState; subjectId: string | null; setSubject: (id: string) => void; openLesson: (m: Module, l: LessonRef) => void; practice: () => void; quick: () => void; openGift: () => void; openSim: (s: Sim, color: string) => void; toast: (m: string) => void; goProfile: () => void }
const mins = (id: string) => { const n = LESSONS[id]?.ex.length ?? 5; return Math.max(4, Math.round(n * 1.4)); };
const pctOf = (a: number, b: number) => (b ? Math.round(a / b * 100) : 0) + '%';

export default function PathView({ state, openLesson, practice, quick, openGift, openSim, toast, goProfile }: Props) {
  const p = state.profile!;
  const path = useMemo(() => buildPath(p), [p]);
  const nx = nextInPath(path, state);
  const upcoming = path.filter(i => !state.done[i.id] && i.id !== nx?.id).slice(0, 6);
  const doneIn = path.filter(i => state.done[i.id]).length;
  const levels = (['a', 'b', 'c'] as const).map(lv => { const xs = path.filter(i => i.lvl === lv); return { lv, n: xs.length, d: xs.filter(i => state.done[i.id]).length }; }).filter(x => x.n);
  const pct = Math.min(1, state.tXp / p.goal);
  const [all, setAll] = useState(false);
  const go = (i: PathItem) => hasContent(i.id) ? openLesson(i.m, i.l) : toast('ეს გაკვეთილი მზადდება');

  return <div className="home">
    <section className="ph">
      <p className="eyebrow">შენი გზა · {p.direction === 'special' ? 'სპეციალური მასწავლებელი' : 'საერთო პედაგოგიური ბირთვი'}</p>
      <h1>{expOf(p).path}</h1>
      <LevelLine xp={state.xp} />
      <p className="mut small">მორგებულია შენს გამოცდილებასა ({expOf(p).title}) და თვითშეფასებაზე.</p>
      {!rated(p) && <p className="note">შეაფასე საკუთარი კომპეტენცია, რომ გზა შენზე მორგებული იყოს. <button className="linkbtn" onClick={goProfile}>შეფასება</button></p>}
    </section>

    <section className="hero">
      {nx ? <>
        <span className="hero-k">{done(state) ? 'გააგრძელე' : 'დაიწყე'} · {nx.area.title} · {LVL_NAMES[nx.lvl]}</span>
        <h2>{nx.l.title}</h2>
        <div className="hbar" aria-hidden="true"><i style={{ width: pct * 100 + '%' }} /></div>
        <div className="hero-f">
          <span>დღის მიზანი {state.tXp} / {p.goal} · დაახლოებით {mins(nx.id)} წუთი</span>
          <button className="btn mint" onClick={() => go(nx)}>{done(state) ? 'გაგრძელება' : 'დაწყება'} <Arrow /></button>
        </div>
      </> : <>
        <span className="hero-k">შენი გზის ყველა მზა გაკვეთილი გავლილია</span>
        <h2>გაიმეორე ვარჯიშით, სანამ ახალი გაკვეთილები დაემატება</h2>
        <div className="hero-f"><span /><button className="btn mint" onClick={practice}>ვარჯიში</button></div>
      </>}
    </section>

    <StoryCard chapters={story(p, state)} openSim={openSim} />
    <Quests state={state} openGift={openGift} />

    <section className="pprog panel">
      <div className="pp-top"><b>გზის პროგრესი</b><span className="mut small">{doneIn} / {path.length} გაკვეთილი</span></div>
      <div className="pbar big" aria-hidden="true"><i style={{ width: pctOf(doneIn, path.length) }} /></div>
      {levels.map(x => <div className="pp-row" key={x.lv}><span>{LVL_NAMES[x.lv]}</span><div className="pbar" aria-hidden="true"><i style={{ width: pctOf(x.d, x.n) }} /></div><span className="mut small">{x.d} / {x.n}</span></div>)}
      <div className="pp-foot"><WeekStrip streak={state.streak} last={state.last} /><div className="row"><button className="btn quiet sm" onClick={practice}>ვარჯიში</button><button className="btn sm" onClick={quick}>სწრაფი რაუნდი</button></div></div>
    </section>

    <h2 className="sec">შემდეგი გაკვეთილები</h2>
    <div className="tiles">{upcoming.map(i => {
      const ready = hasContent(i.id);
      return <button key={i.id} className={'tile' + (ready ? '' : ' soon')} style={{ background: i.area.color }} onClick={() => go(i)}>
        <span className="tile-k">{i.area.title}</span>
        <span className="tile-t">{i.l.title}</span>
        <span className="tile-f"><span className="tile-m">{ready ? <><PlaySm /> {mins(i.id)} წუთი</> : <><ClockSm /> მზადდება</>}</span><em>{LVL_NAMES[i.lvl]}</em></span>
      </button>;
    })}</div>

    <h2 className="sec">კლასის სიმულაციები</h2>
    <div className="sims">{story(p, state).map(c => <button key={c.sim.id} className={'simcard' + (c.open ? '' : ' soon')} style={{ background: c.area.color }} onClick={() => c.open ? openSim(c.sim, c.area.color) : toast('ეს სცენა წინა თავის დასრულების შემდეგ გაიხსნება')}>
      <span className="sc-k">თავი {c.n} · {c.area.title}</span>
      <span className="sc-t">{c.sim.title}</span>
      <span className="sc-f"><span>{c.sim.place}</span><em>{c.done ? '★'.repeat(stars(state.sims![c.sim.id].score)) : c.open ? 'ახალი' : <LockSm />}</em></span>
    </button>)}</div>

    <div className="allhead"><h2 className="sec">ყველა გაკვეთილი</h2><button className="btn quiet sm" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'დამალვა' : 'ჩვენება'}</button></div>
    {all && <AllLessons state={state} openLesson={openLesson} toast={toast} />}
  </div>;
}
const done = (s: AppState) => Object.keys(s.done).length > 0;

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

// დონე: სახელი და ზოლი
function LevelLine({ xp }: { xp: number }) {
  const L = levelOf(xp);
  return <div className="lvline"><b>{L.title}</b><div className="pbar" aria-hidden="true"><i style={{ width: L.pct * 100 + '%' }} /></div><span className="mut small">{L.to === null ? 'უმაღლესი დონე' : `შემდეგ დონემდე ${L.left} ქულა`}</span></div>;
}

// დღის სამი ამოცანა და საჩუქარი
function Quests({ state, openGift }: { state: AppState; openGift: () => void }) {
  const qv = questView(state, true);
  return <section className="panel quests">
    <div className="pp-top"><b>დღის ამოცანები</b><span className="mut small">{qv.done} / 3</span></div>
    {qv.list.map((q, k) => <div className={'qrow' + (q.ok ? ' ok' : '')} key={q.id}>
      <span className="qi" style={{ background: QBG[k] }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16233a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={q.ok ? 'M5 13l4 4L19 7' : QI[q.icon]} /></svg></span>
      <span className="qt"><span>{q.title}</span><span className="pbar" aria-hidden="true"><i style={{ width: q.v / q.target * 100 + '%', background: QC[k] }} /></span></span>
      <span className="qn">{q.v} / {q.target}</span>
    </div>)}
    {qv.got ? <p className="qgift done">საჩუქარი გახსნილია. ხვალ ახალი ამოცანები დაგხვდება.</p>
      : qv.all ? <button className="btn mint qgift-btn" onClick={openGift}><GiftIcon /> საჩუქრის გახსნა: {GIFT} ქულა</button>
      : <p className="qgift"><GiftIcon /> სამივეს შესრულებაზე საჩუქრის ყუთი გაიხსნება</p>}
  </section>;
}
const GiftIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z" /></svg>;

const stars = (sc: number) => sc >= 8 ? 3 : sc >= 5 ? 2 : 1;

// სიუჟეტის ბარათი: მიმდინარე თავი, მენტორის რეპლიკა და სცენის დაწყება
function StoryCard({ chapters, openSim }: { chapters: Chapter[]; openSim: (s: Sim, color: string) => void }) {
  if (!chapters.length) return null;
  const cur = chapters.find(c => !c.done) || null;
  const nDone = chapters.filter(c => c.done).length;
  return <section className="story">
    <div className="st-top"><span>{cur ? `თავი ${cur.n} · ${cur.title}` : 'სასწავლო წელი დასრულდა'}</span><span className="st-n">{nDone} / {chapters.length}</span></div>
    <div className="st-steps" aria-hidden="true">{chapters.map(c => <i key={c.n} className={c.done ? 'd' : c === cur ? 'c' : ''} />)}</div>
    <div className="st-talk">
      <span className="st-av" aria-hidden="true"><svg width="44" height="44" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#f3e1f7" /><circle cx="20" cy="17" r="8" fill="#c98aa0" /><path d="M7 38c1.5-7.5 6.5-11 13-11s11.5 3.5 13 11" fill="#8f5f9e" /><circle cx="17" cy="17" r="1.2" fill="#16233a" /><circle cx="23" cy="17" r="1.2" fill="#16233a" /><path d="M17 20.5c2 1.4 4 1.4 6 0" stroke="#16233a" strokeWidth="1.2" fill="none" strokeLinecap="round" /></svg></span>
      <div className="st-bub"><b>მენტორი მასწავლებელი</b><p>{cur ? cur.sim.hook : 'მთელი სასწავლო წელი გაიარე. შეგიძლია ნებისმიერი სცენა თავიდან სცადო და უკეთესი შედეგი მიიღო.'}</p></div>
    </div>
    {cur && <button className="btn mint glowb" onClick={() => openSim(cur.sim, cur.area.color)}>სცენის დაწყება <Arrow /></button>}
  </section>;
}
