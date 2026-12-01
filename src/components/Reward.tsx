import { useEffect, useMemo } from 'react';
import type { AppState } from '../types';
import { BADGES } from '../state';
import { levelOf, questView } from '../fun';
import { sfx } from '../sound';
import { School } from './Icons';
import { areaOfLesson, floorsOf } from '../path';

export interface RewardData { lesson?: string; gain: number; bonus: number; bonusLabel?: string; acc: number; xpBefore: number; badges: string[] }
interface Props { data: RewardData; state: AppState; title: string; sub?: string; third?: { v: string; t: string; n?: string }; second?: { v: string; t: string; n?: string }; children?: React.ReactNode }

const COLS = ['#7fd1ae', '#f2a65a', '#8fb4f0', '#f3c6dc', '#ffd76a'];

// ჯილდოს მომენტი: კონფეტი, ხის ზრდა, ქულები, ახალი მიღწევები, დონის ზოლი და დღის ამოცანები
export default function Reward({ data, state, title, sub, second, third, children }: Props) {
  const before = levelOf(data.xpBefore), after = levelOf(state.xp);
  const up = after.n > before.n;
  const qv = questView(state, true);
  const confetti = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: Math.random() * 100, d: (i * 0.13) % 2.4, c: COLS[i % COLS.length], r: Math.random() > .5 })), []);
  useEffect(() => { sfx.done(); if (up) { const t = setTimeout(() => sfx.level(), 900); return () => clearTimeout(t); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="res reward">
    <div className="confetti" aria-hidden="true">{confetti.map((c, i) => <i key={i} className={c.r ? 'r' : ''} style={{ left: c.x + '%', background: c.c, animationDelay: c.d + 's' }} />)}</div>
    <div className="rw-tree"><School floors={floorsOf(state.profile!, state)} size={230} hi={data.lesson ? areaOfLesson(state.profile!, data.lesson) : undefined} /></div>
    <h2>{title}</h2>
    {sub && <p className="mut">{sub}</p>}
    <div className="rw-stats">
      <div className="g"><span>შუქი</span><b>+{data.gain}</b>{data.bonus > 0 && <em>{data.bonusLabel ?? 'ბონუსი'} +{data.bonus}</em>}</div>
      {second ? <div className="b"><span>{second.t}</span><b>{second.v}</b>{second.n && <em>{second.n}</em>}</div>
        : <div className="b"><span>სიზუსტე</span><b>{data.acc}%</b>{data.acc === 100 && <em>უშეცდომოდ</em>}</div>}
      <div className="o"><span>{third?.t ?? 'სერია'}</span><b>{third?.v ?? state.streak}</b><em>{third?.n ?? 'დღე ზედიზედ'}</em></div>
    </div>
    {data.badges.map(id => { const b = BADGES.find(x => x.id === id); return b && <div className="rw-badge" key={id}>
      <span className="rw-star" style={{ background: b.color }}><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" /></svg></span>
      <span><small>ახალი მიღწევა</small><b>{b.title}</b><span>{b.desc}</span></span>
    </div>; })}
    {up && <div className="rw-up" role="status"><b>ახალი დონე!</b> {after.title}</div>}
    <div className="rw-lvl">
      <div className="rw-lvl-h"><b>{after.title}</b><span className="mut">{after.to === null ? 'უმაღლესი დონე' : `შემდეგ დონემდე ${after.left} შუქი`}</span></div>
      <div className="rw-bar" aria-hidden="true"><i style={{ ['--from' as any]: (up ? 0 : before.pct * 100) + '%', ['--to' as any]: after.pct * 100 + '%' }} /></div>
    </div>
    <div className="rw-q">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z" /></svg>
      <span>{qv.got ? 'დღის საჩუქარი უკვე გახსნილია. ხვალ ახალი ამოცანები დაგხვდება.' : qv.all ? 'დღის სამივე ამოცანა შესრულდა: საჩუქარი მთავარ გვერდზე გელოდება.' : `დღის ამოცანები: ${qv.done} / 3 შესრულებულია`}</span>
    </div>
    {children}
  </div>;
}
