import { useEffect, useRef, useState } from 'react';
import type { AppState } from '../types';
import { earned, today, yesterday } from '../state';
import { bump } from '../fun';
import { sfx } from '../sound';
import { Close } from './Icons';
import Reward from './Reward';
import type { RewardData } from './Reward';

export interface RoundCard { q: string; a: boolean; e: string; ref?: string }
interface Props { cards: RoundCard[]; state: AppState; update: (f: (s: AppState) => AppState) => void; onClose: () => void; stop?: string }

const TIME = 75;
const R = 22, C = 2 * Math.PI * R;

// სწრაფი რაუნდი: სიმართლე თუ მცდარი, დროით, ზედიზედ სწორ პასუხებზე ორმაგი ქულით
export default function Round({ cards, state, update, onClose, stop }: Props) {
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>('intro');
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(TIME);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState<RoundCard[]>([]);
  const [flash, setFlash] = useState<'' | 'ok' | 'no'>('');
  const [dx, setDx] = useState(0);
  const [result, setResult] = useState<RewardData | null>(null);
  const [third, setThird] = useState<{ v: string; t: string; n: string }>();
  const drag = useRef<{ x: number; id: number } | null>(null);
  const busy = useRef(false);
  const ended = useRef(false);

  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, []);
  useEffect(() => {
    if (phase !== 'play') return;
    const t0 = Date.now(), start = left;
    const iv = window.setInterval(() => {
      const l = Math.max(0, start - (Date.now() - t0) / 1000);
      setLeft(prev => { if (Math.ceil(l) !== Math.ceil(prev) && l <= 5 && l > 0) sfx.tick(); return l; });
      if (l <= 0) { clearInterval(iv); end(); }
    }, 100);
    return () => clearInterval(iv);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const card = cards[i];
  const mult = combo >= 3 ? 2 : 1;

  function answer(v: boolean) {
    if (phase !== 'play' || busy.current || !card) return;
    busy.current = true;
    const good = v === card.a;
    if (good) {
      const c = combo + 1; setCombo(c); setMaxCombo(m => Math.max(m, c)); setRight(r => r + 1);
      setScore(s => s + (c >= 4 ? 2 : 1)); c >= 4 ? sfx.combo(c) : sfx.ok(); setFlash('ok');
    } else { setCombo(0); setWrong(w => [...w, card]); sfx.no(); setFlash('no'); }
    setDx(v ? 400 : -400);
    window.setTimeout(() => {
      setFlash(''); setDx(0); busy.current = false;
      if (i + 1 >= cards.length) end(); else setI(i + 1);
    }, 420);
  }

  // დასრულება: ქულა, რეკორდი, დღის ამოცანები და სერია
  const scoreRef = useRef(0); scoreRef.current = score;
  const comboRef = useRef(0); comboRef.current = maxCombo;
  const rightRef = useRef(0); rightRef.current = right;
  const wrongRef = useRef(0); wrongRef.current = wrong.length;
  const wrongCards = useRef<RoundCard[]>([]); wrongCards.current = wrong;
  function end() {
    if (ended.current) return; ended.current = true;
    window.setTimeout(() => {
      const sc = scoreRef.current, mc = comboRef.current, answered = rightRef.current + wrongRef.current;
      const gain = Math.min(25, sc), best = state.rb ?? 0, t = today();
      const before = earned(state);
      const apply = (s0: AppState): AppState => {
        let s = bump(bump(s0, 'round1', 1), 'combo5', mc, 'max');
        const n = { ...s, xp: s.xp + gain, tXp: s.tXp + gain, rb: Math.max(s.rb ?? 0, sc), rn: (s.rn ?? 0) + 1, cb: Math.max(s.cb ?? 0, mc) };
        if (n.last !== t) { n.streak = n.last === yesterday() ? n.streak + 1 : 1; n.last = t; }
        n.best = Math.max(n.best, n.streak);
        if (stop) { n.pq = { ...(n.pq || {}), [stop]: 1 }; const r = wrongCards.current.flatMap(w => w.ref ? [w.ref] : []); if (r.length && !s.pq?.[stop]) n.miss = { ...(n.miss || {}), [stop]: r }; }
        return n;
      };
      update(apply);
      const nb = earned(apply(state)).filter(b => !before.includes(b));
      setThird({ v: String(sc), t: 'რაუნდის ქულა', n: sc > best ? 'ახალი რეკორდი' : `რეკორდი: ${best}` });
      setResult({ gain, bonus: 0, acc: answered ? Math.round(rightRef.current / answered * 100) : 0, xpBefore: state.xp, badges: nb });
      setPhase('done');
    }, 450);
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (phase === 'play') { if (e.key === 'ArrowLeft') answer(false); if (e.key === 'ArrowRight') answer(true); }
      else if (phase === 'intro' && e.key === 'Enter') setPhase('play');
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });

  const onDown = (e: React.PointerEvent) => { if (phase !== 'play' || busy.current) return; drag.current = { x: e.clientX, id: e.pointerId }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const onMove = (e: React.PointerEvent) => { if (drag.current) setDx(e.clientX - drag.current.x); };
  const onUp = () => { if (!drag.current) return; drag.current = null; if (Math.abs(dx) > 90) answer(dx > 0); else setDx(0); };

  return <div className="ov round" role="dialog" aria-modal="true" aria-label="სწრაფი რაუნდი">
    <header className="rd-top">
      <button className="rd-x" aria-label="დახურვა" onClick={onClose}><Close size={18} /></button>
      <div className="rd-title"><span>სწრაფი რაუნდი</span><b>სიმართლეა თუ მცდარი?</b></div>
      {phase === 'done' ? <span style={{ width: 52 }} /> : <div className="rd-timer" role="timer" aria-label={`დარჩენილია ${Math.ceil(left)} წამი`}>
        <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r={R} fill="none" stroke="#2f4060" strokeWidth="5" /><circle cx="26" cy="26" r={R} fill="none" stroke={left <= 10 ? '#f2a65a' : '#7fd1ae'} strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - left / TIME)} transform="rotate(-90 26 26)" /></svg>
        <span>{Math.ceil(left)}</span>
      </div>}
    </header>

    {phase === 'intro' && <div className="rd-intro">
      <div className="rd-big"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" /></svg></div>
      <h2>{TIME} წამი, {cards.length} დებულება</h2>
      <ul>
        <li>გადაწიე ბარათი მარჯვნივ, თუ დებულება სიმართლეა, ან მარცხნივ, თუ მცდარია. შეგიძლია ღილაკებიც გამოიყენო.</li>
        <li>ზედიზედ სამი სწორი პასუხის შემდეგ ყოველი სწორი პასუხი ორ ქულად ითვლება.</li>
        <li>შეცდომებს ბოლოს ახსნით ერთად ნახავ.</li>
      </ul>
      {(state.rb ?? 0) > 0 && <p className="mut">შენი რეკორდი: {state.rb}</p>}
      <button className="btn mint big" autoFocus onClick={() => setPhase('play')}>დაწყება</button>
    </div>}

    {phase === 'play' && card && <div className="rd-play">
      <div className="rd-score">
        <div><span>ქულა</span><b>{score}</b></div>
        <div className={'rd-combo' + (mult > 1 ? ' hot' : '')}><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c2 4 7 7 7 12a7 7 0 0 1-14 0c0-3 2-6 4-8 1 2 2 3 3 3 0-3-1-5 0-7z" /></svg>
          <span><b>{combo >= 1 ? `ზედიზედ ${combo}` : 'სერია'}</b><small>{mult > 1 ? 'ქულები ორმაგდება' : 'სამის შემდეგ ორმაგი ქულა'}</small></span></div>
      </div>
      <div className="rd-dots" aria-hidden="true">{cards.map((_, k) => <i key={k} className={k < i ? 'd' : k === i ? 'c' : ''} />)}</div>
      <div className="rd-stack">
        <div className="rd-back b2" /><div className="rd-back b1" />
        <div className={'rd-card' + (flash ? ' ' + flash : '') + (drag.current ? ' drag' : '')} key={i}
          style={{ transform: `translateX(${dx}px) rotate(${dx / 18}deg)` }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span className="rd-k">დებულება {i + 1} / {cards.length}</span>
          <p>{card.q}</p>
          {flash && <span className={'rd-flash ' + flash}>{flash === 'ok' ? 'სწორია!' : card.a ? 'ეს სიმართლეა' : 'ეს მცდარია'}</span>}
          <span className="rd-hint" aria-hidden="true"><span>← მცდარია</span><span>სიმართლეა →</span></span>
        </div>
      </div>
      <div className="rd-btns">
        <button className="rd-no" onClick={() => answer(false)}>მცდარია</button>
        <button className="rd-yes" onClick={() => answer(true)}>სიმართლეა</button>
      </div>
    </div>}

    {phase === 'done' && result && <div className="lx"><div className="lcard">
      <Reward data={result} state={state} title={left <= 0 ? 'დრო ამოიწურა!' : 'რაუნდი დასრულდა!'} sub={`სწორი პასუხი: ${right} · ზედიზედ საუკეთესო: ${maxCombo}`} third={third}>
        {wrong.length > 0 && <div className="rd-review"><p className="eyebrow">გავიმეოროთ შეცდომები</p>
          {wrong.map((w, k) => <div key={k} className="rd-rev"><b>{w.a ? 'სიმართლეა' : 'მცდარია'}:</b> {w.q}<p className="mut small">{w.e}</p></div>)}</div>}
      </Reward>
      <div className="rd-end"><button className="btn" autoFocus onClick={onClose}>დასრულება</button></div>
    </div></div>}
  </div>;
}
