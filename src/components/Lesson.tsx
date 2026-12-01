import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, Exercise, LessonContent } from '../types';
import { Close, Heart, Mascot } from './Icons';
import { BADGES, earned, today, yesterday } from '../state';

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
  const [result, setResult] = useState<{ gain: number; acc: number; badges: string[] } | null>(null);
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
  const footRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, []);
  const x = queue[0];
  const hearts = state.hearts;
  useEffect(() => { setSel(null); setAns([]); setML(null); setMatched([]); setCls({}); setText(''); }, [x?.key]);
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

  function feedback(good: boolean, answer: string, open = false) {
    setLast({ ok: good, ans: answer, open }); setPhase('fb');
    if (good) setOk(o => o + 1);
    else {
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
    let gain = run.practice ? 5 : (run.id && state.done[run.id] ? 5 : 10);
    if (mis === 0) gain += 5;
    const apply = (s: AppState): AppState => {
      const n = { ...s, xp: s.xp + gain, tXp: s.tXp + gain, played: s.played + 1 };
      if (n.last !== t) { n.streak = n.last === yesterday() ? n.streak + 1 : 1; n.last = t; }
      n.best = Math.max(n.best, n.streak);
      if (run.practice) n.hearts = Math.min(5, n.hearts + 1);
      else if (run.id) { n.done = { ...n.done, [run.id]: { at: t, perfect: mis === 0 } }; if (mis === 0) n.perfect = n.perfect + 1; }
      return n;
    };
    update(apply);
    const nb = earned(apply(state)).filter(b => !before.includes(b));
    setResult({ gain, acc: Math.round(total / (total + mis) * 100), badges: nb });
    setPhase('done');
  }
  function saveChallenge() {
    if (run.id && run.content.ch) {
      const entry = { id: Date.now(), lesson: run.id, lt: run.title, ch: run.content.ch, note: note.trim(), date: today(), tried: false, ref: '' };
      update(s => ({ ...s, journal: [entry, ...s.journal] }));
      toast('გამოწვევა შეინახა ჟურნალში');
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
    <div className="lt">
      <button className="x" aria-label="დახურვა" onClick={() => (phase === 'done' || phase === 'nohearts') ? onClose() : setConfirmClose(true)}><Close /></button>
      <div className="bar" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: progress + '%' }} /></div>
      {run.practice ? <span className="small mut b">ვარჯიში</span> : <span className="stat"><Heart />{hearts}</span>}
    </div>

    <div className="lx"><div>
      {phase === 'card' && <div className="card-intro">
        <p className="kind">ახსნის ბარათი</p>
        <h2 className="q">{run.title}</h2>
        {run.content.goal && <p className="goal"><b>მიზანი:</b> {run.content.goal}</p>}
        <p className="cardtext">{run.content.card}</p>
        {run.content.std && <p className="small mut">{run.content.std}</p>}
      </div>}

      {(phase === 'ask' || phase === 'fb') && s && <div key={x.key}>
        <p className={'kind' + (s.k === 'sc' || s.k === 'two' ? ' sc' : s.k === 'err' ? ' er' : '')}>{KIND[s.k]}</p>
        {s.k === 'gap'
          ? <h2 className="q">{s.q.split('___')[0]}<span className="blank">{sel !== null && x.opts ? x.opts[sel].t : ' '}</span>{s.q.split('___')[1]}</h2>
          : <h2 className="q">{s.q}</h2>}

        {x.opts && <div className={'opts' + (s.k === 'tf' ? ' tfg' : '') + (s.k === 'two' ? ' twog' : '')}>{x.opts.map((o, i) => {
          const st = phase === 'fb' ? (o.ok ? ' right' : i === sel ? ' wrong' : '') : (i === sel ? ' sel' : '');
          return <button key={i} className={'opt' + st} disabled={phase === 'fb'} onClick={() => setSel(i)}>
            <span className="kn">{s.k === 'two' ? (i === 0 ? 'ა' : 'ბ') : i + 1}</span>
            <span>{s.k === 'two' && <b className="tlab">მასწავლებელი {i === 0 ? 'ა' : 'ბ'}: </b>}{o.t}</span></button>;
        })}</div>}

        {s.k === 'ord' && <>
          <div className="ans">{ans.map((v, j) => <button key={v} className="chip on" disabled={phase === 'fb'} onClick={() => setAns(ans.filter(a => a !== v))}><b>{j + 1}.</b> {s.items[v]}</button>)}
            {!ans.length && <span className="mut small">შეეხე ნაბიჯებს სწორი თანმიმდევრობით</span>}</div>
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
            return <button key={i} className={'line' + st} disabled={phase === 'fb'} onClick={() => setSel(i)}>{ln}</button>;
          })}
        </div>}

        {s.k === 'open' && <div>
          <textarea value={text} onChange={e => setText(e.target.value)} disabled={phase === 'fb'} placeholder="შენი პასუხი (მინიმუმ ათი სიმბოლო)" aria-label="შენი პასუხი" />
          {phase === 'fb' && <div className="model"><p><b>ნიმუშის პასუხი:</b> {s.model}</p><p className="b">შეამოწმე შენი პასუხი:</p><ul>{s.check.map((c, i) => <li key={i}>{c}</li>)}</ul></div>}
        </div>}
      </div>}

      {phase === 'done' && result && <div className="res">
        <Mascot size={100} />
        <h2>{run.practice ? 'ვარჯიში დასრულდა!' : 'გაკვეთილი დასრულდა!'}</h2>
        <div className="tiles">
          <div className="tile"><b className="c-y">+{result.gain}</b><span>XP</span></div>
          <div className="tile"><b className="c-g">{result.acc}%</b><span>სიზუსტე</span></div>
          <div className="tile"><b className="c-o">{state.streak}</b><span>დღიანი სერია</span></div>
        </div>
        {result.badges.length > 0 && <p><b>ახალი ჯილდო:</b> {result.badges.map(id => BADGES.find(b => b.id === id)?.title).join(', ')}</p>}
        {run.practice && <p className="mut">ერთი გული დაგიბრუნდა.</p>}
        {!run.practice && run.content.ch && <div className="ch">
          <h3>კლასის გამოწვევა</h3><p>{run.content.ch}</p>
          <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="როგორ გამოიყენებ შენს საგანსა და კლასში? (არასავალდებულო)" aria-label="შენი გეგმა" />
          <p className="small mut">ჩანაწერში მოსწავლეების სახელებს ნუ მიუთითებ.</p>
        </div>}
        {run.content.src && !run.practice && <p className="small mut src">წყარო: {run.content.src}</p>}
      </div>}

      {phase === 'nohearts' && <div className="res">
        <Heart size={96} />
        <h2>გულები ამოიწურა</h2>
        <p className="mut">გულები ხვალ განახლდება. მანამდე კი ვარჯიშით შეგიძლია ერთი გული დაიბრუნო. შეცდომა სწავლის ნაწილია!</p>
      </div>}
    </div></div>

    <div className={'lf' + (phase === 'fb' ? (last?.ok ? ' ok' : ' bad') : '')}><div>
      {phase === 'card' && <><span /><button className="btn" ref={footRef} onClick={() => setPhase('ask')}>დავალებებზე გადასვლა</button></>}
      {phase === 'ask' && (s?.k === 'mt'
        ? <span className="mut">შეეხე ერთ ბარათს მარცხნივ და მის წყვილს მარჯვნივ</span>
        : <><span className="mut small hide-m">{x?.opts ? 'შეგიძლია გამოიყენო ციფრები და Enter' : ''}</span><button className="btn" disabled={!ready} onClick={check}>{s?.k === 'open' ? 'ნიმუშთან შედარება' : 'შემოწმება'}</button></>)}
      {phase === 'fb' && last && <>
        <div className="fbt" role="status">
          <b>{last.open ? 'შეადარე ნიმუშს' : last.ok ? 'სწორია!' : 'ჯერ არა'}</b>
          {!last.ok && last.ans && <p><b>სწორი პასუხი:</b> {last.ans}</p>}
          <p>{s?.e}</p>
          {!last.ok && <p className="small">ამ დავალებას გაკვეთილის ბოლოს კიდევ ერთხელ ნახავ.</p>}
        </div>
        <button className={'btn' + (last.ok ? '' : ' red')} ref={footRef} onClick={next}>გაგრძელება</button></>}
      {phase === 'done' && (!run.practice && run.content.ch
        ? <><button className="btn ghost" onClick={onClose}>გამოტოვება</button><button className="btn" ref={footRef} onClick={saveChallenge}>ჟურნალში შენახვა</button></>
        : <><span /><button className="btn" ref={footRef} onClick={onClose}>გაგრძელება</button></>)}
      {phase === 'nohearts' && <><span /><button className="btn" onClick={onClose}>ბილიკზე დაბრუნება</button></>}
    </div></div>

    {confirmClose && <div className="modal" onClick={e => { if (e.target === e.currentTarget) setConfirmClose(false); }}><div className="card">
      <h3>გაკვეთილის დატოვება?</h3><p className="mut">ამ გაკვეთილის პროგრესი არ შეინახება.</p>
      <div className="row"><button className="btn red" autoFocus onClick={onClose}>დატოვება</button><button className="btn ghost" onClick={() => setConfirmClose(false)}>გაგრძელება</button></div>
    </div></div>}
  </div>;
}
