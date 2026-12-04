import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, Exercise, LessonContent } from '../types';
import { Arrow, Close, Energy } from './Icons';
import { earned, today, yesterday } from '../state';
import { balance, bump, comboBonus, COST, spend } from '../fun';
import { sfx } from '../sound';
import Reward from './Reward';
import type { RewardData } from './Reward';
import { CardBoard, MatchBoard, OrderBoard, SortBoard, cardParts } from './Boards';

const shuffle = <T,>(a: T[]): T[] => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const KIND: Record<string, string> = { mc: 'აირჩიე სწორი პასუხი', sc: 'სიტუაცია', tf: 'სიმართლეა თუ მცდარი?', gap: 'შეავსე გამოტოვებული', ord: 'დაალაგე სწორი თანმიმდევრობით', mt: 'დააწყვილე', cls: 'დაალაგე კატეგორიებად', err: 'იპოვე შეცდომა', open: 'ჩამოაყალიბე საკუთარი სიტყვებით' };

interface Inst { src: Exercise; key: number; ref?: string; retry?: boolean; opts?: { t: string; ok: boolean }[]; bank?: { t: string; i: number }[]; L?: { t: string; i: number }[]; R?: { t: string; i: number }[]; items?: { t: string; c: number; i: number }[] }
let KEY = 0;
function inst(x: Exercise, ref?: string): Inst {
  const y: Inst = { src: x, key: ++KEY, ref };
  if (x.k === 'tf') y.opts = [{ t: 'სიმართლეა', ok: x.a === true }, { t: 'მცდარია', ok: x.a === false }];
  else if ('o' in x) y.opts = shuffle(x.o.map((t, i) => ({ t, ok: i === x.a })));
  if (x.k === 'ord') { let b; do { b = shuffle(x.items.map((t, i) => ({ t, i }))); } while (b.every((c, j) => c.i === j)); y.bank = b; }
  if (x.k === 'mt') { y.L = shuffle(x.pairs.map((p, i) => ({ t: p[0], i }))); y.R = shuffle(x.pairs.map((p, i) => ({ t: p[1], i }))); }
  if (x.k === 'cls') y.items = shuffle(x.items.map(([t, c], i) => ({ t, c, i })));
  return y;
}

export interface LessonRun { id: string | null; title: string; content: LessonContent; practice: boolean; refs?: string[]; fix?: string }
interface Props { run: LessonRun; state: AppState; update: (f: (s: AppState) => AppState) => void; onClose: () => void; toast: (m: string) => void }

export default function Lesson({ run, state, update, onClose, toast }: Props) {
  const ab = state.profile?.direction === 'abit';
  const total = run.content.ex.length;
  const [phase, setPhase] = useState<'card' | 'ask' | 'fb' | 'fixintro' | 'done' | 'nohearts'>(run.content.card && !run.practice ? 'card' : 'ask');
  const [queue, setQueue] = useState<Inst[]>(() => run.content.ex.map((x, i) => inst(x, run.refs ? run.refs[i] : run.id ? run.id + '#' + i : undefined)));
  const missed = useRef(new Set<string>());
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
  const [matched, setMatched] = useState<number[]>([]);
  const [shown, setShown] = useState(1);
  const [cls, setCls] = useState<Record<number, number>>({});
  const [text, setText] = useState('');
  const [hid, setHid] = useState<number[]>([]);
  const footRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, []);
  const x = queue[0];
  const hearts = state.hearts;
  useEffect(() => { setSel(null); setAns([]); setMatched([]); setCls({}); setText(''); setHid([]); }, [x?.key]);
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
      setMis(m => m + 1); if (x.ref) missed.current.add(x.ref);
      if (!run.practice) update(s => ({ ...s, hearts: Math.max(0, s.hearts - 1) }));
      setQueue(q => [...q, { ...inst(x.src, x.ref), retry: true }]);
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
    // ძირითადი დავალებების შემდეგ: შეცდომების გასწორება ამავე გაკვეთილის ბოლოს
    setQueue(rest); setPhase(rest[0].retry && !queue[0].retry && !run.fix ? 'fixintro' : 'ask');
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
      else if (run.id) {
        // პირველი გავლისას დაშვებული შეცდომები გზაზე ცალკე გაჩერებად გამოჩნდება
        if (!s0.done[run.id] && missed.current.size) n.miss = { ...(n.miss || {}), [run.id]: [...missed.current] };
        n.done = { ...n.done, [run.id]: { at: t, perfect: mis === 0 } }; if (mis === 0) n.perfect = n.perfect + 1;
      }
      if (run.fix) n.fix = { ...(n.fix || {}), [run.fix]: 1 };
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
        else if (phase === 'card') { e.preventDefault(); nextCard(); }
      }
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });

  const parts = run.content.card ? cardParts(run.content.card) : 0;
  const nextCard = () => { if (shown < parts) { setShown(shown + 1); sfx.tick(); } else setPhase('ask'); };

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
      {run.practice ? <span className="small mut">{run.fix ? 'გამოსწორება' : 'ვარჯიში'}</span> : <Energy n={hearts} />}
    </header>

    <div className="lx"><div className="lcard">
      {phase === 'card' && <CardBoard title={run.title} goal={run.content.goal} text={run.content.card!} std={run.content.std} shown={shown} />}

      {(phase === 'ask' || phase === 'fb') && s && <div key={x.key}>
        <p className="eyebrow kindrow">{x.retry && !run.fix ? <span className="fixtag">გასწორება</span> : null}<KindIcon k={s.k} />{KIND[s.k]}<span className="kcount">{Math.min(ok + 1, total)} / {total}</span></p>
        {s.k === 'gap'
          ? <h2 className="q">{s.q.split('___')[0]}<span className="blank">{sel !== null && x.opts ? x.opts[sel].t : '\u00a0'}</span>{s.q.split('___')[1]}</h2>
          : <h2 className="q">{s.q}</h2>}

        {x.opts && <div className={'opts' + (s.k === 'tf' ? ' tfg' : '')}>{x.opts.map((o, i) => {
          const st = phase === 'fb' ? (o.ok ? ' right' : i === sel ? ' wrong' : '') : (i === sel ? ' sel' : '');
          const gone = hid.includes(i) && phase !== 'fb';
          return <button key={i} className={'opt' + st + (gone ? ' gone' : '')} disabled={phase === 'fb' || gone} aria-pressed={i === sel} onClick={() => setSel(i)}>
            {s.k === 'tf' ? <span className={'tfi ' + (i === 0 ? 'y' : 'n')} aria-hidden="true">{i === 0 ? '✓' : '✗'}</span> : <span className="olet" aria-hidden="true">{'აბგდევ'[i]}</span>}
            <span>{o.t}</span></button>;
        })}</div>}

        {s.k === 'ord' && <OrderBoard items={s.items} bank={x.bank!} ans={ans} setAns={setAns} disabled={phase === 'fb'} fb={phase === 'fb'} />}

        {s.k === 'mt' && <MatchBoard L={x.L!} R={x.R!} matched={matched} disabled={phase === 'fb'} onMatch={i => {
          const m = [...matched, i]; setMatched(m); sfx.tick();
          if (m.length === x.L!.length) feedback(true, '');
        }} />}

        {s.k === 'cls' && <SortBoard items={x.items!} cats={s.cats} cls={cls} setCls={setCls} disabled={phase === 'fb'} fb={phase === 'fb'} />}

        {s.k === 'err' && <div className="doc">
          <p className="doc-h">{s.ctx}</p>
          {s.lines.map((ln, i) => {
            const st = phase === 'fb' ? (i === s.a ? ' right' : i === sel ? ' wrong' : '') : (i === sel ? ' sel' : '');
            return <button key={i} className={'line' + st} disabled={phase === 'fb'} aria-pressed={i === sel} onClick={() => setSel(i)}><span className="ln" aria-hidden="true">{i + 1}</span><span>{ln}</span></button>;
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
        title={run.fix ? 'შეცდომები გამოსწორებულია!' : run.practice ? 'ვარჯიში დასრულდა!' : 'გაკვეთილი დასრულდა!'}
        sub={run.practice ? 'ენერგიის ერთი ერთეული აღდგა.' : `„${run.title}“ · სკოლაში ახალი ფანჯარა აინთო`}>
        {!run.practice && run.content.ch && <div className="ch">
          <p className="eyebrow">{ab ? 'პრაქტიკული ნაბიჯი' : 'კლასის გამოწვევა'}</p><p>{run.content.ch}</p>
          <textarea value={note} onChange={e => setNote(e.target.value)} placeholder={ab ? 'როდის და როგორ შეასრულებ? (არასავალდებულო)' : 'როგორ გამოიყენებ შენს კლასში? (არასავალდებულო)'} aria-label="შენი გეგმა" />
          {!ab && <p className="small mut">ჩანაწერში მოსწავლეების სახელებს ნუ მიუთითებ.</p>}
        </div>}
        {run.content.src && !run.practice && <p className="small mut">წყარო: {run.content.src}</p>}
      </Reward>}

      {phase === 'fixintro' && <div className="res fixintro">
        <span className="fx-ic" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5M9 12l2 2 4-4" /></svg></span>
        <h2>გავასწოროთ შეცდომები</h2>
        <p className="mut">{queue.filter(q => q.retry).length} დავალებაში შეცდი. გაკვეთილი დასრულდება, როცა ყველას სწორად შეასრულებ.</p>
      </div>}
      {phase === 'nohearts' && <div className="res">
        <Energy n={0} />
        <h2>ენერგია ამოიწურა</h2>
        <p className="mut">ენერგია ხვალ აღდგება. მანამდე ვარჯიშით შეგიძლია ერთი ერთეული დაიბრუნო. შეცდომა სწავლის ნაწილია.</p>
      </div>}
    </div></div>

    <footer className="lf"><div>
      {phase === 'card' && <><button className="btn quiet sm" onClick={() => setPhase('ask')}>გამოტოვება</button><button className="btn" ref={footRef} onClick={nextCard}>{shown < parts ? 'შემდეგი' : 'დავალებებზე გადასვლა'} <Arrow /></button></>}
      {phase === 'ask' && (s?.k === 'mt'
        ? <span className="pairs" aria-label={`${matched.length} / ${x.L!.length} წყვილი`}>{x.L!.map((_, k) => <i key={k} className={k < matched.length ? 'on' : ''} />)}<span className="mut small">{matched.length} / {x.L!.length} წყვილი</span></span>
        : <>{x?.opts && x.opts.length >= 3 && hid.length === 0 ? <button className="btn quiet sm hintbtn" onClick={hint}>მინიშნება · {COST.hint} შუქი</button> : <span className="mut small hide-m">{x?.opts ? 'შეგიძლია გამოიყენო ციფრები და შეყვანის ღილაკი' : ''}</span>}<button className="btn" disabled={!ready} onClick={check}>{s?.k === 'open' ? 'ნიმუშთან შედარება' : 'შემოწმება'}</button></>)}
      {phase === 'fb' && <><span /><button className="btn" ref={footRef} onClick={next}>გაგრძელება <Arrow /></button></>}
      {phase === 'done' && (!run.practice && run.content.ch
        ? <><button className="btn quiet" onClick={onClose}>გამოტოვება</button><button className="btn" ref={footRef} onClick={saveChallenge}>ჟურნალში შენახვა</button></>
        : <><span /><button className="btn" ref={footRef} onClick={onClose}>დასრულება</button></>)}
      {phase === 'fixintro' && <><span /><button className="btn" ref={footRef} onClick={() => setPhase('ask')}>გასწორების დაწყება <Arrow /></button></>}
      {phase === 'nohearts' && <><span /><button className="btn" onClick={onClose}>მთავარზე დაბრუნება</button></>}
    </div></footer>

    {confirmClose && <div className="modal" onClick={e => { if (e.target === e.currentTarget) setConfirmClose(false); }}><div className="panel">
      <h3>გაკვეთილის დატოვება?</h3><p className="mut">ამ გაკვეთილის პროგრესი არ შეინახება.</p>
      <div className="row"><button className="btn danger" autoFocus onClick={onClose}>დატოვება</button><button className="btn quiet" onClick={() => setConfirmClose(false)}>გაგრძელება</button></div>
    </div></div>}
  </div>;
}

const KP: Record<string, string> = {
  mc: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  sc: 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6',
  tf: 'M20 6L9 17l-5-5',
  gap: 'M4 7h16M4 12h5M15 12h5M4 17h16M10 12h4',
  ord: 'M10 6h11M10 12h11M10 18h11M4 6h1M4 12h1M4 18h1',
  mt: 'M7 7h3M14 7h3M7 17h3M14 17h3M10 7c2 0 2 10 4 10M10 17c2 0 2-10 4-10',
  cls: 'M3 7h7v13H3zM14 7h7v13h-7zM3 4h18',
  err: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  open: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
};
const KindIcon = ({ k }: { k: string }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={KP[k] || KP.mc} /></svg>;
