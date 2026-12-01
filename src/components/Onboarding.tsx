import { useState } from 'react';
import type { Profile } from '../types';
import { SUBJECTS_ON, subjectById } from '../catalog';
import { DirectionPicker, ExpPicker, GoalPicker, LevelPicker, ModePicker, RolePicker, SelfPicker, SubjectPicker } from './Settings';
import { areasFor, buildPath, expOf, LVL_NAMES, rated } from '../path';
import { LeafMark } from './Icons';
import AccountBox from './AccountBox';
import type { Account, AccountInfo } from '../account';

export default function Onboarding({ onDone, acc, account }: { onDone: (p: Profile) => void; acc: AccountInfo; account: Account | null }) {
  const [login, setLogin] = useState(false);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ direction: 'general', role: 'subject', subjects: [], main: null, levels: [], mode: 'both', goal: 20, unlockAll: false, exp: 'e1', self: {} });
  const set = (x: Partial<Profile>) => setP(o => ({ ...o, ...x }));
  const special = p.direction === 'special';

  const all = [
    { key: 'hello', t: 'დამეხმარე · მასწავლე · გამაძლიერე', d: 'მასწავლე მასწავლებლის მეგზურია. ყოველდღე ხუთიდან ათ წუთამდე: ერთი პროფესიული იდეა, მოკლე დავალებები, კლასის სიმულაციები და ერთი პრაქტიკული ნაბიჯი შენი კლასისთვის.', ok: true, body: <div className="trio">{['დამეხმარე', 'მასწავლე', 'გამაძლიერე'].map((w, i) => <div key={w} className={'tri' + (i === 1 ? ' on' : '')} style={{ animationDelay: i * .4 + 's' }}><LeafMark size={i === 1 ? 64 : 48} /><span>{w}</span></div>)}</div> },
    { key: 'dir', t: 'შენი მიმართულება', d: 'მიმართულება განსაზღვრავს, რომელ ბილიკს ნახავ.', ok: true, body: <DirectionPicker value={p.direction} onChange={direction => set({ direction })} /> },
    { key: 'role', t: 'შენი პროფესიული როლი', d: 'როლის მიხედვით ბილიკს დამატებითი მოდულები ემატება.', ok: true, body: <RolePicker value={p.role} onChange={role => set({ role, levels: role === 'primary' && !p.levels.length ? ['primary'] : p.levels })} /> },
    { key: 'subj', t: 'რომელ საგანს ასწავლი?', d: 'შეგიძლია რამდენიმე აირჩიო. პირველი არჩეული ძირითადი საგანი იქნება.', ok: p.role !== 'subject' || p.subjects.length > 0, body: <SubjectPicker p={p} set={set} /> },
    { key: 'lvl', t: 'რომელ საფეხურზე მუშაობ?', d: special ? 'მასალის მაგალითები საფეხურის მიხედვით შეირჩევა.' : 'საგნობრივი ცოდნის მოდულები საფეხურის მიხედვით შეირჩევა.', ok: p.levels.length > 0, body: <LevelPicker value={p.levels} onChange={levels => set({ levels })} /> },
    { key: 'mode', t: 'რა გინდა, რომ ისწავლო?', d: 'საერთო პედაგოგიური ბირთვი ყველასთვის ხელმისაწვდომია. რეჟიმს ნებისმიერ დროს შეცვლი პროფილში.', ok: true, body: <ModePicker value={p.mode} onChange={mode => set({ mode })} /> },
    { key: 'exp', t: 'რამდენი ხანია ასწავლი?', d: 'გამოცდილება განსაზღვრავს, რა სიღრმიდან დაიწყება შენი გზა.', ok: true, body: <ExpPicker value={p.exp} onChange={exp => set({ exp })} /> },
    { key: 'self', t: 'როგორ აფასებ საკუთარ კომპეტენციას?', d: 'შეაფასე თითოეული სფერო. სწორი ან არასწორი პასუხი არ არსებობს: შენი გზა სუსტ სფეროებს წინ წამოწევს და ძლიერებში ღრმა საკითხებით დაიწყება.', ok: rated(p), body: <SelfPicker p={p} set={set} /> },
    { key: 'path', t: 'შენი გზა: ' + expOf(p).path, d: 'საერთო პედაგოგიური ბირთვი, მორგებული შენს გამოცდილებასა და თვითშეფასებაზე. გზას ნებისმიერ დროს შეცვლი პროფილში.', ok: true, body: <PathSummary p={p} /> },
    { key: 'goal', t: 'დღის მიზანი', d: 'ერთი გაკვეთილი დაახლოებით ათ შუქს გაძლევს. შუქით სასწავლო წლის ახალ თავებს ანთებ, სერიას იცავ და ენერგიას აღიდგენ.', ok: true, body: <GoalPicker value={p.goal} onChange={goal => set({ goal })} /> },
  ];
  const steps = special ? all.filter(s => ['hello', 'dir', 'exp', 'self', 'path', 'goal'].includes(s.key)) : all.filter(s => ['hello', 'dir', 'exp', 'self', 'path', 'goal'].includes(s.key) || (SUBJECTS_ON && !['exp', 'self', 'path'].includes(s.key)));
  const s = steps[Math.min(step, steps.length - 1)];
  const next = () => {
    if (s.key === 'subj' && p.levels.length === 0 && p.main) {
      const subj = subjectById(p.main); if (subj) set({ levels: subj.levels.filter(l => l !== 'primary' || p.role === 'primary').slice(0, 2) });
    }
    if (step < steps.length - 1) setStep(step + 1); else onDone(p);
  };
  return <div className="ob">
    <header className="ob-top">
      <div className="brand"><LeafMark /><span className="bn">მასწავლე</span></div>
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

// შეჯამება: საიდან იწყება გზა თითოეულ სფეროში
function PathSummary({ p }: { p: Profile }) {
  const path = buildPath(p);
  const first = (id: string) => path.find(i => i.area.id === id)?.lvl;
  const list = areasFor(p).map(a => ({ a, r: p.self[a.id] ?? 2 })).sort((x, y) => x.r - y.r);
  return <div className="psum">
    {list.map(({ a, r }) => <div key={a.id} className="psrow"><i style={{ background: a.color }} aria-hidden="true" /><span><b>{a.title}</b>
      <em>{r <= 2 ? 'პრიორიტეტი · ' : ''}იწყება: {LVL_NAMES[first(a.id) ?? 'a']}</em></span></div>)}
    <p className="mut small">გზაში {path.length} გაკვეთილია. სუსტი სფეროების გაკვეთილები უფრო ხშირად შეგხვდება.</p>
  </div>;
}
