import { useState } from 'react';
import type { Profile } from '../types';
import { SUBJECTS_ON, subjectById } from '../catalog';
import { DirectionPicker, GoalPicker, LevelPicker, ModePicker, RolePicker, SubjectPicker } from './Settings';
import { LeafMark, Tree } from './Icons';
import AccountBox from './AccountBox';
import type { Account, AccountInfo } from '../account';

export default function Onboarding({ onDone, acc, account }: { onDone: (p: Profile) => void; acc: AccountInfo; account: Account | null }) {
  const [login, setLogin] = useState(false);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ direction: 'general', role: 'subject', subjects: [], main: null, levels: [], mode: 'both', goal: 20, unlockAll: false });
  const set = (x: Partial<Profile>) => setP(o => ({ ...o, ...x }));
  const special = p.direction === 'special';

  const all = [
    { key: 'hello', t: 'ყოველდღე ცოტა, მაგრამ რეგულარულად', d: 'ხუთიდან ათ წუთამდე: ერთი პროფესიული იდეა, მოკლე დავალებები და ერთი პრაქტიკული ნაბიჯი შენი კლასისთვის. ყოველი გავლილი გაკვეთილი შენს ზრდის ხეს ერთ ფოთოლს მატებს.', ok: true, body: <div className="ob-art"><Tree done={18} size={260} /></div> },
    { key: 'dir', t: 'შენი მიმართულება', d: 'მიმართულება განსაზღვრავს, რომელ ბილიკს ნახავ.', ok: true, body: <DirectionPicker value={p.direction} onChange={direction => set({ direction })} /> },
    { key: 'role', t: 'შენი პროფესიული როლი', d: 'როლის მიხედვით ბილიკს დამატებითი მოდულები ემატება.', ok: true, body: <RolePicker value={p.role} onChange={role => set({ role, levels: role === 'primary' && !p.levels.length ? ['primary'] : p.levels })} /> },
    { key: 'subj', t: 'რომელ საგანს ასწავლი?', d: 'შეგიძლია რამდენიმე აირჩიო. პირველი არჩეული ძირითადი საგანი იქნება.', ok: p.role !== 'subject' || p.subjects.length > 0, body: <SubjectPicker p={p} set={set} /> },
    { key: 'lvl', t: 'რომელ საფეხურზე მუშაობ?', d: special ? 'მასალის მაგალითები საფეხურის მიხედვით შეირჩევა.' : 'საგნობრივი ცოდნის მოდულები საფეხურის მიხედვით შეირჩევა.', ok: p.levels.length > 0, body: <LevelPicker value={p.levels} onChange={levels => set({ levels })} /> },
    { key: 'mode', t: 'რა გინდა, რომ ისწავლო?', d: 'საერთო პედაგოგიური ბირთვი ყველასთვის ხელმისაწვდომია. რეჟიმს ნებისმიერ დროს შეცვლი პროფილში.', ok: true, body: <ModePicker value={p.mode} onChange={mode => set({ mode })} /> },
    { key: 'goal', t: 'დღის მიზანი', d: 'ერთი გაკვეთილი დაახლოებით ათი ქულაა.', ok: true, body: <GoalPicker value={p.goal} onChange={goal => set({ goal })} /> },
  ];
  const steps = special ? all.filter(s => ['hello', 'dir', 'lvl', 'goal'].includes(s.key)) : SUBJECTS_ON ? all : all.filter(s => ['hello', 'dir', 'goal'].includes(s.key));
  const s = steps[Math.min(step, steps.length - 1)];
  const next = () => {
    if (s.key === 'subj' && p.levels.length === 0 && p.main) {
      const subj = subjectById(p.main); if (subj) set({ levels: subj.levels.filter(l => l !== 'primary' || p.role === 'primary').slice(0, 2) });
    }
    if (step < steps.length - 1) setStep(step + 1); else onDone(p);
  };
  return <div className="ob">
    <header className="ob-top">
      <div className="brand"><LeafMark /><span>ზრდის ბილიკი</span></div>
      {step > 0 && <span className="mut small">ნაბიჯი {step} / {steps.length - 1}</span>}
    </header>
    <div className="ob-card">
      {step > 0 && <div className="ob-prog" aria-hidden="true"><i style={{ width: (step / (steps.length - 1) * 100) + '%' }} /></div>}
      <h1>{s.t}</h1><p className="mut lead">{s.d}</p>
      {s.body}
      {step === 0 && acc.status !== 'off' && <div className="ob-login">
        {login || acc.email ? <AccountBox acc={acc} account={account} compact /> : <button className="linkbtn" onClick={() => setLogin(true)}>უკვე გაქვს ანგარიში? შესვლა</button>}
      </div>}
      <div className="ob-foot">
        {step > 0 ? <button className="btn quiet" onClick={() => setStep(step - 1)}>უკან</button> : <span />}
        <button className="btn" disabled={!s.ok} onClick={next}>{step === 0 ? 'დავიწყოთ' : step === steps.length - 1 ? 'ბილიკის შექმნა' : 'გაგრძელება'}</button>
      </div>
    </div>
  </div>;
}
