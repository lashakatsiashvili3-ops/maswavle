import { useState } from 'react';
import type { Profile } from '../types';
import { subjectById } from '../catalog';
import { GoalPicker, LevelPicker, ModePicker, RolePicker, SubjectPicker } from './Settings';
import { Mascot } from './Icons';

export default function Onboarding({ onDone }: { onDone: (p: Profile) => void }) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ role: 'subject', subjects: [], main: null, levels: [], mode: 'both', goal: 20, unlockAll: false });
  const set = (x: Partial<Profile>) => setP(o => ({ ...o, ...x }));

  const steps = [
    { t: 'გამარჯობა, კოლეგა!', d: 'ყოველდღე ხუთი-ათი წუთი: ერთი პედაგოგიური იდეა და ერთი პრაქტიკული გამოწვევა შენი კლასისთვის. ჯერ რამდენიმე კითხვა, რომ ბილიკი შენზე მოვარგოთ.', ok: true, body: <div className="ob-hero"><Mascot size={120} /></div> },
    { t: 'რა არის შენი პროფესიული როლი?', d: 'როლის მიხედვით ბილიკს დამატებითი მოდულები ემატება.', ok: true, body: <RolePicker value={p.role} onChange={role => set({ role, levels: role === 'primary' && !p.levels.length ? ['primary'] : p.levels })} /> },
    { t: 'რომელ საგანს ასწავლი?', d: 'შეგიძლია რამდენიმე აირჩიო. პირველი არჩეული ძირითადი საგანი იქნება.', ok: p.role !== 'subject' || p.subjects.length > 0, body: <SubjectPicker p={p} set={set} /> },
    { t: 'რომელ საფეხურზე ასწავლი?', d: 'საგნობრივი ცოდნის მოდულები საფეხურის მიხედვით შეირჩევა.', ok: p.levels.length > 0, body: <LevelPicker value={p.levels} onChange={levels => set({ levels })} /> },
    { t: 'რა გინდა, რომ ისწავლო?', d: 'საერთო პედაგოგიური ბირთვი ყველასთვის ხელმისაწვდომია. რეჟიმს ნებისმიერ დროს შეცვლი პროფილში.', ok: true, body: <ModePicker value={p.mode} onChange={mode => set({ mode })} /> },
    { t: 'დღის მიზანი', d: 'ერთი გაკვეთილი დაახლოებით ათი ქულაა.', ok: true, body: <GoalPicker value={p.goal} onChange={goal => set({ goal })} /> },
  ];
  const s = steps[step];
  const next = () => {
    if (step === 2 && p.levels.length === 0 && p.main) {
      const subj = subjectById(p.main); if (subj) set({ levels: subj.levels.filter(l => l !== 'primary' || p.role === 'primary').slice(0, 2) });
    }
    if (step < steps.length - 1) setStep(step + 1); else onDone(p);
  };
  return <div className="ob">
    <div className="ob-top">
      {step > 0 ? <button className="btn ghost sm" onClick={() => setStep(step - 1)}>უკან</button> : <span />}
      <div className="dots" aria-label={`ნაბიჯი ${step + 1} ${steps.length}-დან`}>{steps.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      <span />
    </div>
    <div className="ob-body">
      <h1>{s.t}</h1><p className="mut">{s.d}</p>
      {s.body}
    </div>
    <div className="ob-foot"><button className="btn wide" disabled={!s.ok} onClick={next}>{step === 0 ? 'დავიწყოთ' : step === steps.length - 1 ? 'ბილიკის შექმნა' : 'გაგრძელება'}</button></div>
  </div>;
}
