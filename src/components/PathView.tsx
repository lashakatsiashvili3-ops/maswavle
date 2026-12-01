import { useEffect, useMemo, useState } from 'react';
import type { AppState, LessonRef, Module } from '../types';
import { hasContent, isOpen, LESSONS, readyCount, totalCount, tracksFor } from '../catalog';
import type { Track } from '../catalog';
import { buildPath, expOf, LVL_NAMES, nextInPath, rated } from '../path';
import type { PathItem } from '../path';
import { Arrow, CheckSm, ClockSm, Close, LockSm, PlaySm, WeekStrip } from './Icons';

interface Props { state: AppState; subjectId: string | null; setSubject: (id: string) => void; openLesson: (m: Module, l: LessonRef) => void; practice: () => void; toast: (m: string) => void; goProfile: () => void }
const mins = (id: string) => { const n = LESSONS[id]?.ex.length ?? 5; return Math.max(4, Math.round(n * 1.4)); };
const pctOf = (a: number, b: number) => (b ? Math.round(a / b * 100) : 0) + '%';

export default function PathView({ state, openLesson, practice, toast, goProfile }: Props) {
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
      <p className="eyebrow">შენი გზა · საერთო პედაგოგიური ბირთვი</p>
      <h1>{expOf(p).path}</h1>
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

    <section className="pprog panel">
      <div className="pp-top"><b>გზის პროგრესი</b><span className="mut small">{doneIn} / {path.length} გაკვეთილი</span></div>
      <div className="pbar big" aria-hidden="true"><i style={{ width: pctOf(doneIn, path.length) }} /></div>
      {levels.map(x => <div className="pp-row" key={x.lv}><span>{LVL_NAMES[x.lv]}</span><div className="pbar" aria-hidden="true"><i style={{ width: pctOf(x.d, x.n) }} /></div><span className="mut small">{x.d} / {x.n}</span></div>)}
      <div className="pp-foot"><WeekStrip streak={state.streak} last={state.last} /><button className="btn quiet sm" onClick={practice}>ვარჯიში</button></div>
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
