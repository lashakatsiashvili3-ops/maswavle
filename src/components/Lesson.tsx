import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, Exercise, LessonContent } from '../types';
import { Arrow, Close, Energy } from './Icons';
import { earned, today, yesterday } from '../state';
import { balance, bump, comboBonus, COST, spend } from '../fun';
import { sfx } from '../sound';
import Reward from './Reward';
import type { RewardData } from './Reward';

const shuffle = <T,>(a: T[]): T[] => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const KIND: Record<string, string> = { mc: 'აირჩიე სწორი პასუხი', sc: 'სიტუაცია კლასში', two: 'ორი მასწავლებელი', tf: 'სიმართლეა თუ მცდარი?', gap: 'შეავსე გამოტოვებული', ord: 'დაალაგე სწორი თანმიმდევრობით', mt: 'დააწყვილე', cls: 'დაალაგე კატეგორიებად', err: 'იპოვე შეცდომა', open: 'ჩამოაყალიბე საკუთარი სიტყვებით' };

interface Inst { src: Exercise; key: number; opts?: { t: string; ok: boolean }[]; bank?: { t: string; i: number }[]; L?: { t: string; i: number }[]; R?: { t: string; i: number }[]; items?: { t: string; c: number; i: number }[] }
let KEY = 0;
function inst(x: Exercise): Inst {
  const y: Inst = { src: x, key: ++KEY };
  if (x.k === 'tf') y.opts = [{ t: 'სიმართლეა', ok: x.a === true }, { t: 'მცდარია', ok: x.a === false }];
  else if (x.k === 'two') y.opts = x.o.map((t, i) => ({ t, ok: i === x.a }));
  else if ('o' in x) y.opts = shuffle(x.o.map((t, i) => ({ t, ok: i === x.a })));
  if (x.k === 'ord') { let b; do { b = shuffle(x.items.map((t, i) => ({ t, i }))); } while (b.every((c, j) => c.i === j)); y.bank = b; }
  if (x.k === 'mt') { y.L = shuffle(x.pairs.map((p, i) => ({ t: p[0], i }))); y.R = shuffle(x.pairs.map((p, i) => ({ t: p[1], i }))); }
  if (x.k === 'cls') y.items = shuffle(x.items.map(([t, c], i) => ({ t, c, i })));
  return y;
}

export interface LessonRun { id: string | null; title: string; content: LessonContent; practice: boolean }
interface Props { run: LessonRun; state: AppState; update: (f: (s: AppState) => AppState) => void; onClose: () => void; toast: (m: string) => void }

export default function Lesson({ run, state, update, onClose, toast }: Props) {
  const total = run.content.ex.length;
  const [phase, setPhase] = useState<'card' | 'ask' | 'fb' | 'done' | 'nohearts'>(run.content.card && !run.practice ? 'card' : 'ask');
  const [queue, setQueue] = useState<Inst[]>(() => run.content.ex.map(inst));
  const [ok, setOk] = useState(0);
  const [mis, setMis] = useState(0);
  const [last, setLast] = useState<{ ok: boolean; ans: string; open?: boolean } | null>(null);
  const [result, setResult] = useState<RewardData | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [note, setNote] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);
  // პასუხის მდგომარეობა
  const [sel, setSel] = useState<number | null>(null);
  const [ans, setAns] = useState<number[]>([]);
  const [mL, setML] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [bad, setBad] = useState<number[] | null>(null);
  const [cls, setCls] = useState<Record<number, number>>({});
  const [text, setText] = useState('');
  const [hid, setHid] = useState<number[]>([]);
  const footRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, []);
  const x = queue[0];
  const hearts = state.hearts;
  useEffect(() => { setSel(null); setAns([]); setML(null); setMatched([]); setCls({}); setText(''); setHid([]); }, [x?.key]);
  useEffect(() => { if (phase === 'fb' || phase === 'done') footRef.current?.focus(); }, [phase]);

  const ready = useMemo(() => {
    if (!x) return false; const k = x.src.k;
    if (x.opts) return sel !== null;
    if (k === 'ord') return ans.length === (x.bank?.length ?? 0);
    if (k === 'cls') return Object.keys(cls).length === (x.items?.length ?? 0);
    if (k === 'err') return sel !== null;
    if (k === 'open') return text.trim().length >= 10;
    return false;
  }, [x, sel, ans, cls, text]);

  // მინიშნება: ერთ არასწორ პასუხს გამორიცხავს
  function hint() {
    if (!x?.opts) return;
    const bal = balance(state);
    if (bal < COST.hint) { toast(`მინიშნებისთვის საჭიროა ${COST.hint} შუქი. ახლა გაქვს ${bal}.`); return; }
    const wrong = x.opts.map((o, i) => ({ o, i })).filter(({ o, i }) => !o.ok && !hid.includes(i));
    if (!wrong.length) return;
    const k = wrong[Math.floor(Math.random() * wrong.length)].i;
    setHid([...hid, k]); if (sel === k) setSel(null);
    update(st => spend(st, COST.hint)); sfx.tick();
  }
  function feedback(good: boolean, answer: string, open = false) {
    setLast({ ok: good, ans: answer, open }); setPhase('fb');
    if (good) {
      setOk(o => o + 1);
      const c = combo + 1; setCombo(c); setMaxCombo(m => Math.max(m, c));
      if (c >= 3) sfx.combo(c); else sfx.ok();
    } else {
      setCombo(0); sfx.no();
      setMis(m => m + 1);
      if (!run.practice) update(s => ({ ...s, hearts: Math.max(0, s.hearts - 1) }));
      setQueue(q => [...q, inst(x.src)]);
    }
  }
  function check() {
    if (!ready || phase !== 'ask') return;
    const s = x.src;
    if (x.opts) feedback(x.opts[sel!].ok, x.opts.find(o => o.ok)!.t);
    else if (s.k === 'ord') feedback(ans.every((v, j) => v === j), s.items.join(' → '));
    else if (s.k === 'cls') feedback(x.items!.every(it => cls[it.i] === it.c), s.items.map(([t, c]) => `${t} — ${s.cats[c]}`).join('; '));
    else if (s.k === 'err') feedback(sel === s.a, s.lines[s.a]);
    else if (s.k === 'open') feedback(true, s.model, true);
  }
  function next() {
    if (!run.practice && hearts <= 0 && last && !last.ok) { setPhase('nohearts'); return; }
    const rest = queue.slice(1);
    if (!rest.length) { finish(); return; }
    setQueue(rest); setPhase('ask');
  }
  function finish() {
    const before = earned(state);
    const t = today();
    let base = run.practice ? 5 : (run.id && state.done[run.id] ? 5 : 10);
    if (mis === 0) base += 5;
    const bonus = comboBonus(maxCombo), gain = base + bonus;
    const apply = (s0: AppState): AppState => {
      let s = s0;
      if (run.practice) s = bump(s, 'practice1', 1);
      else { s = bump(s, 'lessons2', 1); if (mis === 0) s = bump(s, 'perfect1', 1); }
      s = bump(s, 'combo5', maxCombo, 'max');
      const n = { ...s, xp: s.xp + gain, tXp: s.tXp + gain, played: s.played + 1, cb: Math.max(s.cb ?? 0, maxCombo) };
      if (n.last !== t) { n.streak = n.last === yesterday() ? n.streak + 1 : 1; n.last = t; }
      n.best = Math.max(n.best, n.streak);
      if (run.practice) n.hearts = Math.min(5, n.hearts + 1);
      else if (run.id) { n.done = { ...n.done, [run.id]: { at: t, perfect: mis === 0 } }; if (mis === 0) n.perfect = n.perfect + 1; }
      return n;
    };
    update(apply);
    const nb = earned(apply(state)).filter(b => !before.includes(b));
    setResult({ lesson: run.practice ? undefined : run.id ?? undefined, gain, bonus, bonusLabel: "სერიის ბონუსი", acc: Math.round(total / (total + mis) * 100), xpBefore: state.xp, badges: nb });
    setPhase('done');
  }
  function saveChallenge() {
    if (run.id && run.content.ch) {
      const entry = { id: Date.now(), lesson: run.id, lt: run.title, ch: run.content.ch, note: note.trim(), date: today(), tried: false, ref: '' };
      update(s => bump({ ...s, journal: [entry, ...s.journal] }, 'journal1', 1));
      toast('გამოწვევა ჟურნალში შენახულია');
    }
    onClose();
  }

  // კლავიატურა
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'TEXTAREA' || confirmClose) return;
      if (phase === 'ask' && x?.opts && /^[1-4]$/.test(e.key)) { const i = +e.key - 1; if (i < x.opts.length) setSel(i); }
      else if (e.key === 'Enter') {
        if (phase === 'ask' && ready) { e.preventDefault(); check(); }
        else if (phase === 'card') { e.preventDefault(); setPhase('ask'); }
      }
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });

  function clickRight(i: number) {
    if (mL === null) { toast('ჯერ მარცხენა სვეტიდან აირჩიე'); return; }
    if (i === mL) {
      const m = [...matched, i]; setMatched(m); setML(null);
      if (x.src.k === 'mt' && m.length === x.src.pairs.length) feedback(true, '');
    } else { setBad([mL, i]); setTimeout(() => setBad(null), 600); }
  }

  const progress = Math.min(100, ok / total * 100);
  const s = x?.src;

  return <div className="ov" role="dialog" aria-modal="true" aria-label={run.title}>
    <header className="lt">
      <button className="btn quiet sm" onClick={() => (phase === 'done' || phase === 'nohearts') ? onClose() : setConfirmClose(true)}><Close size={18} /> გასვლა</button>
      <div className="lt-mid">
        <span className="lt-title">{run.title}{run.content.draft && <span className="draft" title="ეს გაკვეთილი ექსპერტის შემოწმებას ელოდება">სამუშაო ვერსია</span>}</span>
        <div className="thin" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: progress + '%' }} /></div>
      </div>
      {combo >= 3 && (phase === 'ask' || phase === 'fb') && <span key={combo} className="combo" role="status"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c2 4 7 7 7 12a7 7 0 0 1-14 0c0-3 2-6 4-8 1 2 2 3 3 3 0-3-1-5 0-7z" /></svg>ზედიზედ {combo}</span>}
      {run.practice ? <span className="small mut">ვარჯიში</span> : <Energy n={hearts} />}
    </header>

    <div className="lx"><div className="lcard">
      {phase === 'card' && <div>
        <p className="eyebrow">ახსნა</p>
        <h2 className="q">{run.title}</h2>
        {run.content.goal && <p className="goal">{run.content.goal}</p>}
        <p className="cardtext">{run.content.card}</p>
        {run.content.std && <p className="small mut">{run.content.std}</p>}
      </div>}

      {(phase === 'ask' || phase === 'fb') && s && <div key={x.key}>
        <p className="eyebrow">{KIND[s.k]} · {Math.min(ok + 1, total)} / {total}</p>
        {s.k === 'gap'
          ? <h2 className="q">{s.q.split('___')[0]}<span className="blank">{sel !== null && x.opts ? x.opts[sel].t : '\u00a0'}</span>{s.q.split('___')[1]}</h2>
          : <h2 className="q">{s.q}</h2>}

        {x.opts && <div className={'opts' + (s.k === 'tf' ? ' tfg' : '')}>{x.opts.map((o, i) => {
          const st = phase === 'fb' ? (o.ok ? ' right' : i === sel ? ' wrong' : '') : (i === sel ? ' sel' : '');
          const gone = hid.includes(i) && phase !== 'fb';
          return <button key={i} className={'opt' + st + (gone ? ' gone' : '')} disabled={phase === 'fb' || gone} aria-pressed={i === sel} onClick={() => setSel(i)}>
            <i className="radio" />
            <span>{s.k === 'two' && <b className="tlab">მასწავლებელი {i === 0 ? 'ა' : 'ბ'}</b>}{o.t}</span></button>;
        })}</div>}

        {s.k === 'ord' && <>
          <ol className="ans">{ans.map((v) => <li key={v}><button className="chip on" disabled={phase === 'fb'} onClick={() => setAns(ans.filter(a => a !== v))}>{s.items[v]}</button></li>)}</ol>
          {!ans.length && <p className="mut small">შეეხე ნაბიჯებს სწორი თანმიმდევრობით</p>}
          <div className="bank">{x.bank!.filter(c => !ans.includes(c.i)).map(c => <button key={c.i} className="chip" disabled={phase === 'fb'} onClick={() => setAns([...ans, c.i])}>{c.t}</button>)}</div>
        </>}

        {s.k === 'mt' && <div className="mt">
          <div className="col">{x.L!.map(c => <button key={c.i} className={'chip' + (matched.includes(c.i) ? ' done' : mL === c.i ? ' sel' : '') + (bad && bad[0] === c.i ? ' bad' : '')} disabled={matched.includes(c.i) || phase === 'fb'} onClick={() => setML(c.i)}>{c.t}</button>)}</div>
          <div className="col">{x.R!.map(c => <button key={c.i} className={'chip' + (matched.includes(c.i) ? ' done' : '') + (bad && bad[1] === c.i ? ' bad' : '')} disabled={matched.includes(c.i) || phase === 'fb'} onClick={() => clickRight(c.i)}>{c.t}</button>)}</div>
        </div>}

        {s.k === 'cls' && <div className="clsl">{x.items!.map(it => <div key={it.i} className={'clsrow' + (phase === 'fb' ? (cls[it.i] === it.c ? ' right' : ' wrong') : '')}>
          <span>{it.t}</span>
          <div className="seg2">{s.cats.map((c, ci) => <button key={ci} aria-pressed={cls[it.i] === ci} className={cls[it.i] === ci ? 'on' : ''} disabled={phase === 'fb'} onClick={() => setCls({ ...cls, [it.i]: ci })}>{c}</button>)}</div>
        </div>)}</div>}

        {s.k === 'err' && <div className="doc">
          <p className="doc-h">{s.ctx}</p>
          {s.lines.map((ln, i) => {
            const st = phase === 'fb' ? (i === s.a ? ' right' : i === sel ? ' wrong' : '') : (i === sel ? ' sel' : '');
            return <button key={i} className={'line' + st} disabled={phase === 'fb'} aria-pressed={i === sel} onClick={() => setSel(i)}>{ln}</button>;
          })}
        </div>}

        {s.k === 'open' && <div>
          <textarea value={text} onChange={e => setText(e.target.value)} disabled={phase === 'fb'} placeholder="შენი პასუხი (მინიმუმ ათი სიმბოლო)" aria-label="შენი პასუხი" />
          {phase === 'fb' && <div className="model"><p><b>ნიმუშის პასუხი:</b> {s.model}</p><p className="b">შეამოწმე შენი პასუხი:</p><ul>{s.check.map((c, i) => <li key={i}>{c}</li>)}</ul></div>}
        </div>}

        {phase === 'fb' && last && <div className={'fb ' + (last.ok ? 'ok' : 'no')} role="status">
          <b>{last.open ? 'შეადარე ნიმუშს' : last.ok ? 'სწორია' : 'ჯერ არა'}</b>
          {!last.ok && last.ans && <p><span className="mut">სწორი პასუხი:</span> {last.ans}</p>}
          <p>{s.e}</p>
          {!last.ok && <p className="small mut">ამ დავალებას გაკვეთილის ბოლოს კიდევ ერთხელ ნახავ.</p>}
        </div>}
      </div>}

      {phase === 'done' && result && <Reward data={result} state={state}
        title={run.practice ? 'ვარჯიში დასრულდა!' : 'გაკვეთილი დასრულდა!'}
        sub={run.practice ? 'ენერგიის ერთი ერთეული აღდგა.' : `„${run.title}“ · სკოლაში ახალი ფანჯარა აინთო`}>
        {!run.practice && run.content.ch && <div className="ch">
          <p className="eyebrow">კლასის გამოწვევა</p><p>{run.content.ch}</p>
          <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="როგორ გამოიყენებ შენს კლასში? (არასავალდებულო)" aria-label="შენი გეგმა" />
          <p className="small mut">ჩანაწერში მოსწავლეების სახელებს ნუ მიუთითებ.</p>
        </div>}
        {run.content.src && !run.practice && <p className="small mut">წყარო: {run.content.src}</p>}
      </Reward>}

      {phase === 'nohearts' && <div className="res">
        <Energy n={0} />
        <h2>ენერგია ამოიწურა</h2>
        <p className="mut">ენერგია ხვალ აღდგება. მანამდე ვარჯიშით შეგიძლია ერთი ერთეული დაიბრუნო. შეცდომა სწავლის ნაწილია.</p>
      </div>}
    </div></div>

    <footer className="lf"><div>
      {phase === 'card' && <><span /><button className="btn" ref={footRef} onClick={() => setPhase('ask')}>დავალებებზე გადასვლა <Arrow /></button></>}
      {phase === 'ask' && (s?.k === 'mt'
        ? <span className="mut small">აირჩიე ბარათი მარცხნივ და მისი წყვილი მარჯვნივ</span>
        : <>{x?.opts && x.opts.length >= 3 && hid.length === 0 ? <button className="btn quiet sm hintbtn" onClick={hint}>მინიშნება · {COST.hint} შუქი</button> : <span className="mut small hide-m">{x?.opts ? 'შეგიძლია გამოიყენო ციფრები და შეყვანის ღილაკი' : ''}</span>}<button className="btn" disabled={!ready} onClick={check}>{s?.k === 'open' ? 'ნიმუშთან შედარება' : 'შემოწმება'}</button></>)}
      {phase === 'fb' && <><span /><button className="btn" ref={footRef} onClick={next}>გაგრძელება <Arrow /></button></>}
      {phase === 'done' && (!run.practice && run.content.ch
        ? <><button className="btn quiet" onClick={onClose}>გამოტოვება</button><button className="btn" ref={footRef} onClick={saveChallenge}>ჟურნალში შენახვა</button></>
        : <><span /><button className="btn" ref={footRef} onClick={onClose}>დასრულება</button></>)}
      {phase === 'nohearts' && <><span /><button className="btn" onClick={onClose}>მთავარზე დაბრუნება</button></>}
    </div></footer>

    {confirmClose && <div className="modal" onClick={e => { if (e.target === e.currentTarget) setConfirmClose(false); }}><div className="panel">
      <h3>გაკვეთილის დატოვება?</h3><p className="mut">ამ გაკვეთილის პროგრესი არ შეინახება.</p>
      <div className="row"><button className="btn danger" autoFocus onClick={onClose}>დატოვება</button><button className="btn quiet" onClick={() => setConfirmClose(false)}>გაგრძელება</button></div>
    </div></div>}
  </div>;
}
