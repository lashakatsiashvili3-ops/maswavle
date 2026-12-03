// ინტერაქტიული დაფები: დაწყვილება, თანმიმდევრობა, კატეგორიებად დალაგება და ახსნის ბარათი
import { useLayoutEffect, useRef, useState } from 'react';

export const PAL = ['#ffb547', '#7fd1ae', '#9cc3ff', '#f3a6c8', '#c7a6ff', '#ff8f6b'];

/* ---------- დაწყვილება: ორი სვეტი და შემაერთებელი ხაზები ---------- */
interface Card { t: string; i: number }
export function MatchBoard({ L, R, matched, onMatch, disabled }: { L: Card[]; R: Card[]; matched: number[]; onMatch: (i: number) => void; disabled: boolean }) {
  const [pick, setPick] = useState<{ s: 'L' | 'R'; i: number } | null>(null);
  const [bad, setBad] = useState<[number, number] | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [lines, setLines] = useState<{ x1: number; y1: number; x2: number; y2: number; c: string }[]>([]);
  useLayoutEffect(() => {
    const w = wrap.current; if (!w) return;
    const calc = () => {
      const b = w.getBoundingClientRect();
      setLines(matched.flatMap((i, k) => {
        const l = refs.current['L' + i]?.getBoundingClientRect(), r = refs.current['R' + i]?.getBoundingClientRect();
        if (!l || !r) return [];
        return [{ x1: l.right - b.left, y1: l.top + l.height / 2 - b.top, x2: r.left - b.left, y2: r.top + r.height / 2 - b.top, c: PAL[k % PAL.length] }];
      }));
    };
    calc();
    const ro = new ResizeObserver(calc); ro.observe(w);
    return () => ro.disconnect();
  }, [matched]);
  const tap = (s: 'L' | 'R', i: number) => {
    if (disabled || matched.includes(i)) return;
    if (!pick || pick.s === s) { setPick(pick && pick.s === s && pick.i === i ? null : { s, i }); return; }
    const l = s === 'L' ? i : pick.i, r = s === 'R' ? i : pick.i;
    setPick(null);
    if (l === r) onMatch(l);
    else { setBad([l, r]); setTimeout(() => setBad(null), 650); }
  };
  const chip = (s: 'L' | 'R', c: Card) => {
    const k = matched.indexOf(c.i), on = k >= 0, col = on ? PAL[k % PAL.length] : undefined;
    const isBad = bad && (s === 'L' ? bad[0] : bad[1]) === c.i;
    const isPick = pick && pick.s === s && pick.i === c.i;
    return <button key={c.i} ref={el => { refs.current[s + c.i] = el; }} className={'mcard ' + s.toLowerCase() + (on ? ' on' : '') + (isPick ? ' pick' : '') + (isBad ? ' bad' : '')}
      style={col ? { borderColor: col, ['--mc' as string]: col } : undefined} disabled={disabled && !on} aria-pressed={!!isPick} onClick={() => tap(s, c.i)}>
      <span className="mk" aria-hidden="true">{on ? k + 1 : ''}</span><span className="mt-t">{c.t}</span>
    </button>;
  };
  return <div className="mt2" ref={wrap}>
    <svg className="mt-lines" aria-hidden="true">{lines.map((q, k) => {
      const mx = (q.x1 + q.x2) / 2;
      return <path key={k} d={`M ${q.x1} ${q.y1} C ${mx} ${q.y1}, ${mx} ${q.y2}, ${q.x2} ${q.y2}`} stroke={q.c} strokeWidth="3" fill="none" strokeLinecap="round" />;
    })}</svg>
    <div className="mcol">{L.map(c => chip('L', c))}</div>
    <div className="mgut" aria-hidden="true" />
    <div className="mcol">{R.map(c => chip('R', c))}</div>
  </div>;
}

/* ---------- თანმიმდევრობა: დანომრილი სლოტები ---------- */
export function OrderBoard({ items, bank, ans, setAns, disabled, fb }: { items: string[]; bank: Card[]; ans: number[]; setAns: (a: number[]) => void; disabled: boolean; fb: boolean }) {
  return <div className="ord2">
    <ol className="slots">{items.map((_, j) => {
      const v = ans[j];
      const st = fb && v !== undefined ? (v === j ? ' right' : ' wrong') : '';
      return <li key={j} className={'slot' + (v === undefined ? ' vacant' : '') + st}>
        <span className="sn">{j + 1}</span>
        {v === undefined ? <span className="sp" aria-hidden="true" /> : <button className="sc" disabled={disabled} onClick={() => setAns(ans.filter(a => a !== v))} aria-label={`${items[v]} — ამოღება`}>{items[v]}</button>}
      </li>;
    })}</ol>
    {bank.some(c => !ans.includes(c.i)) && <div className="bank2">{bank.filter(c => !ans.includes(c.i)).map(c =>
      <button key={c.i} className="chip2" disabled={disabled} onClick={() => setAns([...ans, c.i])}><span className="plus" aria-hidden="true">+</span>{c.t}</button>)}</div>}
  </div>;
}

/* ---------- კატეგორიებად დალაგება: კალათები და ბარათების დასტა ---------- */
interface Item { t: string; c: number; i: number }
export function SortBoard({ items, cats, cls, setCls, disabled, fb }: { items: Item[]; cats: string[]; cls: Record<number, number>; setCls: (r: Record<number, number>) => void; disabled: boolean; fb: boolean }) {
  const left = items.filter(it => cls[it.i] === undefined);
  const top = left[0];
  const put = (ci: number) => { if (top && !disabled) setCls({ ...cls, [top.i]: ci }); };
  const back = (i: number) => { if (disabled) return; const n = { ...cls }; delete n[i]; setCls(n); };
  return <div className="sort2">
    {top && <div className="deck">
      <div className="dk-card" key={top.i}><span className="dk-n">{items.length - left.length + 1} / {items.length}</span><p>{top.t}</p></div>
      {left.length > 1 && <i className="dk-under" aria-hidden="true" />}
      <div className={'dk-btns n' + cats.length}>{cats.map((c, ci) => <button key={ci} className="dk-b" style={{ ['--bc' as string]: PAL[ci % PAL.length] }} disabled={disabled} onClick={() => put(ci)}>{c}</button>)}</div>
    </div>}
    <div className={'bins n' + cats.length + (fb ? ' fb' : '')}>{cats.map((c, ci) => {
      const inBin = items.filter(it => cls[it.i] === ci);
      return <div key={ci} className="bin" style={{ ['--bc' as string]: PAL[ci % PAL.length] }}>
        <div className="bin-h"><span>{c}</span><b>{inBin.length}</b></div>
        {inBin.map(it => <button key={it.i} className={'bchip' + (fb ? (it.c === ci ? ' right' : ' wrong') : '') + (fb ? ' full' : '')} disabled={disabled} onClick={() => back(it.i)} aria-label={fb ? it.t : `${it.t} — დაბრუნება`}>
          {fb && <span className="bmark" aria-hidden="true">{it.c === ci ? '✓' : '✗'}</span>}<span className="bt">{it.t}</span></button>)}
        {!inBin.length && <span className="bin-e" aria-hidden="true" />}
      </div>;
    })}</div>
    {!top && !fb && <p className="mut small center">ბარათზე შეხებით შეგიძლია დააბრუნო და ხელახლა დაალაგო.</p>}
  </div>;
}

/* ---------- ახსნის ბარათი: ნაწილ-ნაწილ ---------- */
export function chunks(text: string): string[] {
  const sents = text.match(/[^.!?]+(?:[.!?]+[“”"»]?|$)/g)?.map(s => s.trim()).filter(Boolean) ?? [text];
  const out: string[] = [];
  for (const s of sents) {
    const last = out[out.length - 1];
    const ex = /^მაგალითად|^მაგ\./.test(s);
    if (last && !ex && !/^მაგალითად/.test(last) && last.length + s.length < 200) out[out.length - 1] = last + ' ' + s;
    else out.push(s);
  }
  return out;
}
const hl = (s: string) => s.split(/(„[^“]+“)/g).map((p, i) => p.startsWith('„') ? <q key={i}>{p.slice(1, -1)}</q> : p);
export function CardBoard({ title, goal, text, std, shown }: { title: string; goal?: string; text: string; std?: string; shown: number }) {
  const parts = chunks(text);
  return <div className="card2">
    <h2 className="q">{title}</h2>
    {goal && <div className="goal2"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg><span>{goal}</span></div>}
    <div className="chunks">{parts.slice(0, shown).map((p, i) => {
      const ex = /^მაგალითად/.test(p);
      return <div key={i} className={'chunk' + (ex ? ' ex' : i === 0 ? ' idea' : '')}>
        <span className="ck-i" aria-hidden="true">{ex
          ? <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 7h4v4c0 3-1.5 5-4 6l-.5-1.5C8 14.8 8.5 13.5 8.5 12H7zm8 0h4v4c0 3-1.5 5-4 6l-.5-1.5c1.5-.7 2-2 2-3.5H15z" /></svg>
          : i === 0 ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" /></svg>
          : <b>{i + 1}</b>}</span>
        <p>{hl(p)}</p>
      </div>;
    })}</div>
    <div className="ck-dots" aria-label={`${Math.min(shown, parts.length)} / ${parts.length}`}>{parts.map((_, i) => <i key={i} className={i < shown ? 'on' : ''} />)}</div>
    {shown >= parts.length && std && <p className="small mut">{std}</p>}
  </div>;
}
export const cardParts = (text: string) => chunks(text).length;
