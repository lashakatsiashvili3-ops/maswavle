import { useEffect } from 'react';
import type { AppState } from '../types';
import { balance, COST, levelOf, spend } from '../fun';
import { sfx } from '../sound';
import { Close, LeafMark } from './Icons';

interface Props { state: AppState; update: (f: (s: AppState) => AppState) => void; onClose: () => void; toast: (m: string) => void }

const EARN: [string, string][] = [
  ['ახალი გაკვეთილი', '+10, უშეცდომოდ +15'],
  ['გავლილი გაკვეთილის გამეორება ან ვარჯიში', '+5'],
  ['ზედიზედ სწორი პასუხები', 'ბონუსი +1-დან +10-მდე'],
  ['სწრაფი რაუნდი', 'რაუნდის ქულა, მაქსიმუმ +25'],
  ['კლასის სიმულაცია', '+10-დან +19-მდე'],
  ['დღის სამივე ამოცანა', 'საჩუქარი +50'],
];

// შუქის პანელი: რისთვის ვაგროვებთ და რაზე ვხარჯავთ
export default function Light({ state, update, onClose, toast }: Props) {
  const bal = balance(state), L = levelOf(state.xp), frz = state.frz ?? 0;
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [onClose]);
  const buy = (cost: number, f: (s: AppState) => AppState, msg: string) => {
    if (bal < cost) { toast(`საჭიროა ${cost} შუქი. ახლა გაქვს ${bal}.`); return; }
    sfx.gift(); update(s => f(spend(s, cost))); toast(msg);
  };
  return <div className="modal" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="panel light" role="dialog" aria-modal="true" aria-label="შუქი">
      <div className="lg-h"><LeafMark size={44} /><div><span className="mut small">შენი შუქი</span><b>{bal}</b></div>
        <button className="icon-btn" aria-label="დახურვა" onClick={onClose} autoFocus><Close /></button></div>
      <p className="small mut">სულ დაგროვებული: {state.xp} · {L.title}. დონე დაგროვებულ შუქზეა დამოკიდებული, ამიტომ ხარჯვა დონეს არ ამცირებს.</p>

      <h3>რაზე ვხარჯავ შუქს</h3>
      <div className="shop">
        <div className="si"><span className="si-i a"><Ico d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" /></span>
          <span className="si-t"><b>სასწავლო წლის ახალი თავი</b><span>ფარანს ანთებ და მომდევნო თავის კლასის სიმულაცია იხსნება. თავი ბილიკზე, ვარსკვლავის ნიშნით გელოდება.</span></span>
          <span className="si-p">{COST.chapter}</span><button className="btn sm" onClick={onClose}>ბილიკზე</button></div>
        <div className="si"><span className="si-i b"><Ico d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6z" /></span>
          <span className="si-t"><b>სერიის დაცვა</b><span>თუ ერთ დღეს გამოტოვებ, სერია არ გაწყდება. შეიძლება ორი გქონდეს. ახლა გაქვს: {frz}.</span></span>
          <span className="si-p">{COST.freeze}</span><button className="btn sm" disabled={frz >= 2} onClick={() => buy(COST.freeze, s => ({ ...s, frz: (s.frz ?? 0) + 1 }), 'სერიის დაცვა დაემატა')}>ყიდვა</button></div>
        <div className="si"><span className="si-i c"><Ico d="M13 2L4 14h7l-1 8 9-12h-7z" /></span>
          <span className="si-t"><b>ენერგიის აღდგენა</b><span>ენერგია სრულად ივსება და გაკვეთილებს დღესვე გააგრძელებ.</span></span>
          <span className="si-p">{COST.energy}</span><button className="btn sm" disabled={state.hearts >= 5} onClick={() => buy(COST.energy, s => ({ ...s, hearts: 5 }), 'ენერგია აღდგა')}>ყიდვა</button></div>
        <div className="si"><span className="si-i d"><Ico d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></span>
          <span className="si-t"><b>მინიშნება გაკვეთილში</b><span>არჩევით კითხვაში ერთ არასწორ პასუხს გამორიცხავს. ღილაკი გაკვეთილის ქვედა ზოლშია.</span></span>
          <span className="si-p">{COST.hint}</span><span /></div>
      </div>

      <h3>როგორ ვაგროვებ შუქს</h3>
      <ul className="earn">{EARN.map(([t, v]) => <li key={t}><span>{t}</span><b>{v}</b></li>)}</ul>
    </div>
  </div>;
}
const Ico = ({ d }: { d: string }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
