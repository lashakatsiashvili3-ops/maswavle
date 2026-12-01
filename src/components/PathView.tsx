import { useState } from 'react';
import type { AppState, LessonRef, Module } from '../types';
import { hasContent, isOpen, nextLesson, readyCount, subjectById, totalCount, tracksFor } from '../catalog';
import type { Track } from '../catalog';
import { Check, Lock, Mascot, Soon, Star } from './Icons';

const COLORS = ['#2f9e5b', '#2a7fb8', '#d9822b', '#c2453a', '#7a5bc4', '#16877d', '#b0841a', '#3b6fb0'];

interface Props { state: AppState; subjectId: string | null; setSubject: (id: string) => void; openLesson: (m: Module, l: LessonRef) => void; practice: () => void; toast: (m: string) => void }

export default function PathView({ state, subjectId, setSubject, openLesson, practice, toast }: Props) {
  const p = state.profile!;
  const tracks = tracksFor(p, subjectId);
  const [tab, setTab] = useState('core');
  const track: Track = tracks.find(t => t.id === tab) || tracks[0];
  const nx = nextLesson(tracks, state);
  const subj = subjectById(subjectId);
  const done = Object.keys(state.done).length;
  let g = 0;

  return <div>
    <div className="hero">
      <Mascot size={96} />
      <div>
        <h1>{done ? 'კარგად მიდიხარ, კოლეგა!' : 'გამარჯობა, კოლეგა!'}</h1>
        <p>{nx ? `შემდეგი გაკვეთილი: ${nx.l.title}` : 'ყველა მზა გაკვეთილი გავლილია. გაიმეორე ვარჯიშით, სანამ ახალი გაკვეთილები დაემატება.'}</p>
        {nx ? <button className="btn" onClick={() => { setTab(nx.track.id); openLesson(nx.m, nx.l); }}>{done ? 'გაგრძელება' : 'დაწყება'}</button>
          : <button className="btn" onClick={practice}>ვარჯიში</button>}
      </div>
    </div>

    <div className="card mobi"><div><b className="small">დღის მიზანი: {state.tXp} / {p.goal} XP</b><div className="bar"><i style={{ width: Math.min(100, state.tXp / p.goal * 100) + '%' }} /></div></div><button className="btn ghost sm" onClick={practice}>ვარჯიში</button></div>

    {p.subjects.length > 1 && <div className="subjsw" role="group" aria-label="საგანი">
      {p.subjects.map(id => <button key={id} className={id === subjectId ? 'on' : ''} aria-pressed={id === subjectId} onClick={() => setSubject(id)}>{subjectById(id)?.name}</button>)}
    </div>}

    <div className="tabs" role="tablist">{tracks.map(t => <button key={t.id} role="tab" aria-selected={t.id === track.id} className={t.id === track.id ? 'on' : ''} onClick={() => setTab(t.id)}>
      {t.label}<small>{readyCount(t.modules)}/{totalCount(t.modules)}</small></button>)}</div>

    <div className="trackhead">
      <h2>{track.title}</h2>
      {(track.id === 'did' || track.id === 'know') && subj && <p className="mut small">{subj.grades}. {subj.news}</p>}
      {track.intro && <p className="mut small">{track.intro}</p>}
      {readyCount(track.modules) === 0 && <p className="soonnote">ამ ბილიკის სტრუქტურა მზადაა, გაკვეთილები კი ეტაპობრივად ემატება. მანამდე გაიარე საერთო ბირთვი.</p>}
    </div>

    {track.modules.map((m, mi) => {
      const c = COLORS[mi % COLORS.length], rc = readyCount([m]);
      return <section className="unit" key={m.id} style={{ ['--c' as any]: c }}>
        <div className="uhead" style={{ background: c }}><small>მოდული {mi + 1}{m.std ? ' · ' + m.std : ''}</small><h3>{m.title}</h3>
          <p>{rc ? `${m.lessons.filter(l => state.done[l.id]).length} / ${rc} მზა გაკვეთილი გავლილია` : 'გაკვეთილები მზადდება'}{rc && rc < m.lessons.length ? ` · ${m.lessons.length - rc} მზადდება` : ''}</p></div>
        <div className="nodes">{m.lessons.map(l => {
          const ready = hasContent(l.id), dn = !!state.done[l.id], op = isOpen(m, l, state), cur = nx?.l.id === l.id;
          const off = Math.round(Math.sin(g++ * 1.15) * 70);
          const cls = 'node' + (!ready ? ' soon' : !op ? ' lock' : '');
          return <div key={l.id} className={'nw' + (cur ? ' cur' : '') + (!ready || !op ? ' dim' : '')} style={{ transform: `translateX(${off}px)` }}>
            {cur && <span className="bubble">დაწყება</span>}
            <button className={cls} aria-label={l.title + (dn ? ', დასრულებული' : !ready ? ', მზადდება' : !op ? ', დაკეტილი' : '')}
              onClick={() => !ready ? toast('ეს გაკვეთილი მზადდება') : !op ? toast('ჯერ ამ მოდულის წინა გაკვეთილი დაასრულე') : openLesson(m, l)}>
              {dn ? <Check /> : !ready ? <Soon /> : op ? <Star /> : <Lock />}
            </button>
            <span className="nl">{l.title}</span>
          </div>;
        })}</div>
      </section>;
    })}
  </div>;
}
