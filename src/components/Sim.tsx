import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppState } from '../types';
import type { Sim as SimT, SimChoice } from '../content/sims';
import { metersFor, WHO } from '../content/sims';
import { earned, today, yesterday } from '../state';
import { bump } from '../fun';
import { sfx } from '../sound';
import { Arrow, Close } from './Icons';
import Reward from './Reward';
import type { RewardData } from './Reward';

interface Props { sim: SimT; color: string; state: AppState; update: (f: (s: AppState) => AppState) => void; onClose: () => void }
const shuffle = <T,>(a: T[]): T[] => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PTS = { g: 3, o: 1, b: 0 } as const;
const QL = { g: 'საუკეთესო არჩევანი', o: 'ნაწილობრივ გამართლებული', b: 'ჯობდა სხვა გზა' } as const;
const parse = (fx: string) => Object.fromEntries(fx.split(' ').map(x => [x[0], Number(x.slice(1))])) as Record<string, number>;
const KEYS = ['ა', 'ბ', 'გ', 'დ'];

// კლასის სიმულაცია: სცენები, არჩევანი, მაჩვენებლების რეაქცია და მენტორის უკუკავშირი
export default function Sim({ sim, color, state, update, onClose }: Props) {
  const [phase, setPhase] = useState<'intro' | 'scene' | 'done'>('intro');
  const [si, setSi] = useState(0);
  const [pick, setPick] = useState<SimChoice | null>(null);
  const [vals, setVals] = useState<Record<string, number>>({ k: 60, e: 60, t: 60, c: 60 });
  const [delta, setDelta] = useState<Record<string, number>>({});
  const [picks, setPicks] = useState<SimChoice[]>([]);
  const [result, setResult] = useState<RewardData | null>(null);
  const fbRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (pick) setTimeout(() => fbRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 150); }, [pick]);
  const opts = useMemo(() => sim.scenes.map(s => shuffle(s.ch)), [sim]);
  const scene = sim.scenes[si];

  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, []);

  function choose(ch: SimChoice) {
    if (pick) return;
    setPick(ch); setPicks(p => [...p, ch]);
    const d = parse(ch.fx); setDelta(d);
    setVals(v => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Math.max(5, Math.min(100, x + (d[k] ?? 0) * 6))])));
    if (ch.q === 'g') sfx.combo(3); else if (ch.q === 'o') sfx.ok(); else sfx.no();
  }
  function next() {
    if (si + 1 < sim.scenes.length) { setSi(si + 1); setPick(null); setDelta({}); return; }
    finish();
  }
  function finish() {
    const score = picks.reduce((a, p) => a + PTS[p.q], 0), good = picks.filter(p => p.q === 'g').length;
    const first = !state.sims?.[sim.id];
    const gain = (first ? 10 : 5) + score;
    const t = today(); const before = earned(state);
    const apply = (s0: AppState): AppState => {
      const s = bump(s0, 'sim1', 1);
      const prev = s.sims?.[sim.id]?.score ?? -1;
      const n = { ...s, xp: s.xp + gain, tXp: s.tXp + gain, sims: { ...(s.sims || {}), [sim.id]: { at: t, score: Math.max(prev, score) } } };
      if (n.last !== t) { n.streak = n.last === yesterday() ? n.streak + 1 : 1; n.last = t; }
      n.best = Math.max(n.best, n.streak);
      return n;
    };
    update(apply);
    const nb = earned(apply(state)).filter(b => !before.includes(b));
    setResult({ gain, bonus: 0, acc: Math.round(good / sim.scenes.length * 100), xpBefore: state.xp, badges: nb });
    setPhase('done');
  }
  const score = picks.reduce((a, p) => a + PTS[p.q], 0);
  const stars = score >= 8 ? 3 : score >= 5 ? 2 : 1;

  return <div className="ov sim" role="dialog" aria-modal="true" aria-label={sim.title}>
    <header className="sim-top">
      <div className="sim-h">
        <button className="icon-btn" aria-label="დახურვა" onClick={onClose}><Close size={18} /></button>
        <div><span className="mut small">{sim.dir === 'abit' ? 'სიმულაცია' : 'კლასის სიმულაცია'} · {sim.place}</span><b>{sim.title}</b></div>
        <span className="draft" title="სცენარი ექსპერტის შემოწმებას ელოდება">სამუშაო ვერსია</span>
      </div>
      {phase !== 'done' && <div className="meters">{metersFor(sim.dir).map(([k, t]) => <div key={k} className={'meter m-' + k}>
        <span className="mt-h"><span>{t}</span>{delta[k] !== undefined && pick && <em key={si + k} className={delta[k] > 0 ? 'up' : delta[k] < 0 ? 'dn' : ''}>{delta[k] > 0 ? '+' + delta[k] : delta[k] === 0 ? '±0' : '−' + Math.abs(delta[k])}</em>}</span>
        <span className="mt-bar" aria-hidden="true"><i style={{ width: vals[k] + '%' }} /></span>
      </div>)}</div>}
      {phase === 'scene' && <div className="sim-steps" aria-hidden="true">{sim.scenes.map((_, k) => <i key={k} className={k < si || (k === si && pick) ? 'd' : k === si ? 'c' : ''} />)}</div>}
    </header>

    <div className="lx"><div className="sim-body">
      {phase === 'intro' && <div className="sim-intro">
        <span className="sim-badge" style={{ background: color }}>{sim.dir === 'abit' ? 'სიმულაცია' : 'კლასის სიმულაცია'}</span>
        <h2>{sim.title}</h2>
        <p className="mut">{sim.place} · სამი სცენა</p>
        <Bubble who="mentor" t={sim.hook} />
        <ul className="mut small"><li>ყოველ სცენაში ოთხი გზიდან აირჩიე ერთი.</li><li>მაჩვენებლები გიჩვენებს, როგორ იმოქმედა შენმა არჩევანმა.</li><li>ცუდი არჩევანიც სწავლის ნაწილია: მენტორი ყოველ ნაბიჯს აგიხსნის.</li></ul>
      </div>}

      {phase === 'scene' && <div key={si}>
        <p className="eyebrow">სცენა {['პირველი', 'მეორე', 'მესამე', 'მეოთხე'][si]}</p>
        {scene.lines.map(([w, t], k) => w === 'narr'
          ? <p key={k} className="sim-narr" style={{ animationDelay: k * .25 + 's' }}>{t}</p>
          : <Bubble key={k} who={w} t={t} delay={k * .25} />)}
        <h3 className="sim-ask">{scene.ask ?? 'რას იზამ?'}</h3>
        <div className="sim-opts">{opts[si].map((ch, k) => {
          const st = pick ? (ch === pick ? ' picked q-' + ch.q : ' faded') : '';
          return <button key={k} className={'sim-opt' + st} disabled={!!pick} onClick={() => choose(ch)}><b>{KEYS[k]}</b><span>{ch.t}</span></button>;
        })}</div>
        {pick && <div ref={fbRef} className={'sim-fb q-' + pick.q} role="status">
          <span className="sim-q">{QL[pick.q]}</span>
          <p className="sim-after">{pick.after}</p>
          <Bubble who="mentor" t={pick.fb} dark />
          {pick.q !== 'g' && <p className="small sim-best"><b>საუკეთესო გზა:</b> {scene.ch.find(c => c.q === 'g')!.t}</p>}
        </div>}
      </div>}

      {phase === 'done' && result && <div className="lcard">
        <Reward data={result} state={state} title="სიმულაცია დასრულდა!" sub={sim.title}
          second={{ v: `${picks.filter(x => x.q === 'g').length} / ${sim.scenes.length}`, t: 'საუკეთესო არჩევანი', n: 'სცენიდან' }}
          third={{ v: '★'.repeat(stars) + '☆'.repeat(3 - stars), t: 'შეფასება', n: `${score} / 9 ქულა` }}>
          <div className="sim-take"><p className="eyebrow">მთავარი იდეა</p><p>{sim.take}</p></div>
          <p className="small mut">სცენარი სამუშაო ვერსიაა და ექსპერტის შემოწმებას ელოდება.</p>
        </Reward>
      </div>}
    </div></div>

    <footer className="lf"><div>
      {phase === 'intro' && <><span /><button className="btn" autoFocus onClick={() => setPhase('scene')}>სცენის დაწყება <Arrow /></button></>}
      {phase === 'scene' && <><span className="mut small">{pick ? '' : 'აირჩიე ერთ-ერთი გზა'}</span><button className="btn" disabled={!pick} onClick={next}>{si + 1 < sim.scenes.length ? 'შემდეგი სცენა' : 'შედეგების ნახვა'} <Arrow /></button></>}
      {phase === 'done' && <><button className="btn quiet" onClick={() => { setPhase('intro'); setSi(0); setPick(null); setPicks([]); setDelta({}); setVals({ k: 60, e: 60, t: 60, c: 60 }); setResult(null); }}>თავიდან ცდა</button><button className="btn" autoFocus onClick={onClose}>დასრულება</button></>}
    </div></footer>
  </div>;
}

function Bubble({ who, t, delay = 0, dark }: { who: keyof typeof WHO; t: string; delay?: number; dark?: boolean }) {
  return <div className={'bub b-' + who + (dark ? ' dark' : '')} style={{ animationDelay: delay + 's' }}>
    <span className="av" aria-hidden="true"><Avatar who={who} /></span>
    <div><b>{WHO[who]}</b><p>{t}</p></div>
  </div>;
}
const AV: Record<string, [string, string, string]> = {
  mentor: ['#f3e1f7', '#c98aa0', '#8f5f9e'], st: ['#dceafe', '#e3b48f', '#3f6fb5'], st2: ['#fde7d4', '#d9a27a', '#c46a2b'],
  cls: ['#e6f6ee', '#c7a07f', '#4fb88d'], parent: ['#fff3c4', '#d8b08c', '#8a6a12'], col: ['#d6f0f2', '#caa184', '#16877d'], asst: ['#eef2f8', '#d2a98a', '#5a6578'],
};
function Avatar({ who }: { who: string }) {
  const [bg, skin, cloth] = AV[who] || AV.st;
  return <svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill={bg} /><circle cx="20" cy="17" r="8" fill={skin} /><path d="M7 38c1.5-7.5 6.5-11 13-11s11.5 3.5 13 11" fill={cloth} /><circle cx="17" cy="17" r="1.2" fill="#16233a" /><circle cx="23" cy="17" r="1.2" fill="#16233a" /><path d="M17 20.5c2 1.4 4 1.4 6 0" stroke="#16233a" strokeWidth="1.2" fill="none" strokeLinecap="round" /></svg>;
}
