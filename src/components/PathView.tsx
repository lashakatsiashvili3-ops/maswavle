import { useEffect, useState } from 'react';
import type { AppState, LessonRef, Module } from '../types';
import { SUBJECTS_ON, hasContent, isOpen, LESSONS, nextLesson, readyCount, subjectById, totalCount, tracksFor } from '../catalog';
import type { Track } from '../catalog';
import { Arrow, CheckSm, ClockSm, Close, LockSm, PlaySm, Ring, Tree, WeekStrip } from './Icons';

interface Props { state: AppState; subjectId: string | null; setSubject: (id: string) => void; openLesson: (m: Module, l: LessonRef) => void; practice: () => void; toast: (m: string) => void }
const mins = (id: string) => { const n = LESSONS[id]?.ex.length ?? 5; return Math.max(4, Math.round(n * 1.4)); };

export default function PathView({ state, subjectId, setSubject, openLesson, practice, toast }: Props) {
  const p = state.profile!;
  const tracks = tracksFor(p, subjectId);
  const [tab, setTab] = useState(tracks[0].id);
  const [open, setOpen] = useState<string | null>(null);
  const track: Track = tracks.find(t => t.id === tab) || tracks[0];
  const nx = nextLesson(tracks, state);
  const subj = p.direction === 'general' ? subjectById(subjectId) : null;
  const done = Object.keys(state.done).length;
  const mod = open ? track.modules.find(m => m.id === open) : null;
  const pct = state.tXp / p.goal;
  useEffect(() => { if (!mod) return; const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [mod]);

  return <div className="home">
    <section className="today">
      <div className="panel daily">
        <Ring pct={pct}><b>{state.tXp}</b><span>/ {p.goal}</span></Ring>
        <div className="daily-txt">
          <p className="eyebrow">{pct >= 1 ? 'დღის მიზანი შესრულდა' : 'დღის მიზანი'}</p>
          {nx ? <>
            <h2>{nx.l.title}</h2>
            <p className="mut small">{nx.track.label} · {nx.m.title} · დაახლოებით {mins(nx.l.id)} წუთი</p>
            <button className="btn" onClick={() => { setTab(nx.track.id); openLesson(nx.m, nx.l); }}>{done ? 'გაგრძელება' : 'დაწყება'} <Arrow /></button>
          </> : <>
            <h2>ყველა მზა გაკვეთილი გავლილია</h2>
            <p className="mut small">გაიმეორე ვარჯიშით, სანამ ახალი გაკვეთილები დაემატება.</p>
            <button className="btn" onClick={practice}>ვარჯიში</button>
          </>}
          <WeekStrip streak={state.streak} last={state.last} />
        </div>
      </div>
      <div className="panel growth">
        <Tree done={done} />
        <div><p className="eyebrow">ზრდის ხე</p><p className="big">{done} <span>ფოთოლი</span></p>
          <p className="mut small">ყოველი გავლილი გაკვეთილი ერთი ფოთოლია.</p>
          <button className="btn quiet sm" onClick={practice}>ვარჯიში</button></div>
      </div>
    </section>

    {SUBJECTS_ON && p.direction === 'general' && p.subjects.length > 1 && <div className="chips-row" role="group" aria-label="საგანი">
      {p.subjects.map(id => <button key={id} className={id === subjectId ? 'on' : ''} aria-pressed={id === subjectId} onClick={() => setSubject(id)}>{subjectById(id)?.name}</button>)}
    </div>}

    {tracks.length > 1 && <div className="seg" role="tablist" aria-label="ბილიკი">{tracks.map(t => <button key={t.id} role="tab" aria-selected={t.id === track.id} className={t.id === track.id ? 'on' : ''} onClick={() => { setTab(t.id); setOpen(null); }}>
      {t.label}<small>{readyCount(t.modules)}/{totalCount(t.modules)}</small></button>)}</div>}

    <div className="trackhead">
      <h2>{track.title}</h2>
      {subj && (track.id === 'did' || track.id === 'know') && <p className="mut small">{subj.grades}. {subj.news}</p>}
      {track.intro && <p className="mut small">{track.intro}</p>}
      {readyCount(track.modules) === 0 && <p className="note">ამ ბილიკის სტრუქტურა მზადაა, გაკვეთილები კი ეტაპობრივად ემატება.</p>}
    </div>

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
          const ready = hasContent(l.id), dn = !!state.done[l.id], op = isOpen(mod, l, state);
          const st = dn ? 'done' : !ready ? 'soon' : !op ? 'lock' : 'open';
          return <li key={l.id}><button className={'lrow ' + st} onClick={() => !ready ? toast('ეს გაკვეთილი მზადდება') : !op ? toast('ჯერ ამ მოდულის წინა გაკვეთილი დაასრულე') : (setOpen(null), openLesson(mod, l))}>
            <span className="lnum">{dn ? <CheckSm /> : i + 1}</span>
            <span className="ltit">{l.title}</span>
            <span className="lst">{dn ? 'გავლილია' : !ready ? <><ClockSm /> მზადდება</> : !op ? <><LockSm /> დაკეტილია</> : <><PlaySm /> {mins(l.id)} წთ</>}</span>
          </button></li>;
        })}</ol>
        {mod.concepts && <p className="mut small">საკვანძო ცნებები: {mod.concepts}</p>}
      </aside>
    </div>}
  </div>;
}
