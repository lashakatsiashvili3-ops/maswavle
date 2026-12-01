import { useState } from 'react';
import type { AppState } from '../types';
import { Close, Tree } from './Icons';

interface Props { state: AppState; update: (f: (s: AppState) => AppState) => void; toast: (m: string) => void }

export default function Journal({ state, update, toast }: Props) {
  const [del, setDel] = useState<number | null>(null);
  const j = state.journal;
  const setEntry = (id: number, x: Partial<AppState['journal'][number]>) => update(s => ({ ...s, journal: s.journal.map(e => e.id === id ? { ...e, ...x } : e) }));
  const copy = async () => {
    const txt = j.map(e => `${e.date} — ${e.lt}\nგამოწვევა: ${e.ch}${e.note ? '\nგეგმა: ' + e.note : ''}\nგამოცდილი: ${e.tried ? 'დიახ' : 'ჯერ არა'}${e.ref ? '\nრეფლექსია: ' + e.ref : ''}`).join('\n\n');
    try { await navigator.clipboard.writeText(txt); toast('ჟურნალი დაკოპირდა'); } catch { toast('კოპირება ვერ მოხერხდა'); }
  };
  return <div>
    <h1 className="pg">კლასის გამოწვევების ჟურნალი</h1>
    <p className="mut lead">აქ ინახება გაკვეთილების ბოლოს მიღებული პრაქტიკული გამოწვევები. მონიშნე, როცა კლასში გამოცდი, და ჩაწერე, როგორ წარიმართა.</p>
    {!j.length ? <div className="panel empty"><Tree done={3} size={160} /><h3>ჟურნალი ჯერ ცარიელია</h3>
      <p className="mut">გაკვეთილის ბოლოს მიიღებ პრაქტიკულ გამოწვევას კლასისთვის. შეინახე ის აქ, მონიშნე, როცა გამოცდი, და ჩაწერე, როგორ წარიმართა.</p></div>
      : <>
        <div className="row between"><span className="mut">{j.length} ჩანაწერი, აქედან {j.filter(e => e.tried).length} გამოცდილი კლასში</span><button className="btn quiet sm" onClick={copy}>ჟურნალის კოპირება</button></div>
        {j.map(e => <div className="panel je" key={e.id}>
          <div className="meta"><div><span className="small mut">{e.date} · {e.lt}</span><h3>{e.ch}</h3></div>
            <button className="del" aria-label="ჩანაწერის წაშლა" onClick={() => setDel(e.id)}><Close size={22} /></button></div>
          {e.note && <p><b>ჩემი გეგმა:</b> {e.note}</p>}
          <label className="chx"><input type="checkbox" checked={e.tried} onChange={ev => { setEntry(e.id, { tried: ev.target.checked }); if (ev.target.checked) toast('შესანიშნავია! ჩაწერე, როგორ წარიმართა.'); }} /> გამოვცადე კლასში</label>
          {e.tried && <><p className="small mut">რეფლექსია: რა მოხდა? რატომ? რა დასკვნა გამოიტანე? რას შეცვლი შემდეგ ჯერზე?</p>
            <textarea value={e.ref} onChange={ev => setEntry(e.id, { ref: ev.target.value })} placeholder="როგორ წარიმართა?" aria-label="რეფლექსია" /></>}
        </div>)}
      </>}
    {del !== null && <div className="modal" onClick={ev => { if (ev.target === ev.currentTarget) setDel(null); }}><div className="panel">
      <h3>ჩანაწერის წაშლა</h3><p className="mut">ეს ჩანაწერი ჟურნალიდან წაიშლება.</p>
      <div className="row"><button className="btn danger" autoFocus onClick={() => { update(s => ({ ...s, journal: s.journal.filter(x => x.id !== del) })); setDel(null); }}>წაშლა</button><button className="btn quiet" onClick={() => setDel(null)}>გაუქმება</button></div>
    </div></div>}
  </div>;
}
