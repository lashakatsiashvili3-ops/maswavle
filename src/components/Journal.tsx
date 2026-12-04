import { useState } from 'react';
import type { AppState } from '../types';
import { Close, LeafMark } from './Icons';

interface Props { state: AppState; update: (f: (s: AppState) => AppState) => void; toast: (m: string) => void }

export default function Journal({ state, update, toast }: Props) {
  // აბიტურიენტისთვის წარწერები კლასის ნაცვლად საკუთარ მზადებას ეხება
  const ab = state.profile?.direction === 'abit';
  const [del, setDel] = useState<number | null>(null);
  const j = state.journal;
  const setEntry = (id: number, x: Partial<AppState['journal'][number]>) => update(s => ({ ...s, journal: s.journal.map(e => e.id === id ? { ...e, ...x } : e) }));
  const copy = async () => {
    const txt = j.map(e => `${e.date} — ${e.lt}\nგამოწვევა: ${e.ch}${e.note ? '\nგეგმა: ' + e.note : ''}\nგამოცდილი: ${e.tried ? 'დიახ' : 'ჯერ არა'}${e.ref ? '\nრეფლექსია: ' + e.ref : ''}`).join('\n\n');
    try { await navigator.clipboard.writeText(txt); toast('ჟურნალი დაკოპირდა'); } catch { toast('კოპირება ვერ მოხერხდა'); }
  };
  return <div>
    <h1 className="pg">{ab ? 'პრაქტიკული ნაბიჯების ჟურნალი' : 'კლასის გამოწვევების ჟურნალი'}</h1>
    <p className="mut lead">{ab ? 'აქ ინახება გაკვეთილების ბოლოს მიღებული პრაქტიკული ნაბიჯები. მონიშნე, როცა შეასრულებ, და ჩაწერე, როგორ წარიმართა.' : 'აქ ინახება გაკვეთილების ბოლოს მიღებული პრაქტიკული გამოწვევები. მონიშნე, როცა კლასში გამოცდი, და ჩაწერე, როგორ წარიმართა.'}</p>
    {!j.length ? <div className="panel empty"><LeafMark size={72} /><h3>ჟურნალი ჯერ ცარიელია</h3>
      <p className="mut">{ab ? 'გაკვეთილის ბოლოს მიიღებ პრაქტიკულ ნაბიჯს შენი მზადებისთვის. შეინახე ის აქ, მონიშნე, როცა შეასრულებ, და ჩაწერე, როგორ წარიმართა.' : 'გაკვეთილის ბოლოს მიიღებ პრაქტიკულ გამოწვევას კლასისთვის. შეინახე ის აქ, მონიშნე, როცა გამოცდი, და ჩაწერე, როგორ წარიმართა.'}</p></div>
      : <>
        <div className="row between"><span className="mut">{j.length} ჩანაწერი, აქედან {j.filter(e => e.tried).length} {ab ? 'შესრულებული' : 'გამოცდილი კლასში'}</span><button className="btn quiet sm" onClick={copy}>ჟურნალის კოპირება</button></div>
        {j.map(e => <div className="panel je" key={e.id}>
          <div className="meta"><div><span className="small mut">{e.date} · {e.lt}</span><h3>{e.ch}</h3></div>
            <button className="del" aria-label="ჩანაწერის წაშლა" onClick={() => setDel(e.id)}><Close size={22} /></button></div>
          {e.note && <p><b>ჩემი გეგმა:</b> {e.note}</p>}
          <label className="chx"><input type="checkbox" checked={e.tried} onChange={ev => { setEntry(e.id, { tried: ev.target.checked }); if (ev.target.checked) toast('შესანიშნავია! ჩაწერე, როგორ წარიმართა.'); }} /> {ab ? 'შევასრულე' : 'გამოვცადე კლასში'}</label>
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
