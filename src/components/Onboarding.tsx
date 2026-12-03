import { useState } from 'react';
import type { Profile } from '../types';
import { SUBJECTS_ON, subjectById } from '../catalog';
import { DirectionPicker, ExpPicker, GoalPicker, LevelPicker, ModePicker, RolePicker, SelfPicker, SubjectPicker } from './Settings';
import { buildPath, expOf, rated, SEQUENCE } from '../path';
import { LeafMark } from './Icons';
import AccountBox from './AccountBox';
import type { Account, AccountInfo } from '../account';

export default function Onboarding({ onDone, acc, account }: { onDone: (p: Profile) => void; acc: AccountInfo; account: Account | null }) {
  const [login, setLogin] = useState(false);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ direction: 'general', role: 'subject', subjects: [], main: null, levels: [], mode: 'both', goal: 20, unlockAll: false, exp: 'e1', self: {} });
  const set = (x: Partial<Profile>) => setP(o => ({ ...o, ...x }));
  const special = p.direction === 'special', abit = p.direction === 'abit';

  const all = [
    { key: 'hello', t: 'დამეხმარე · მასწავლე · გამაძლიერე', d: 'მასწავლე მასწავლებლისა და აბიტურიენტის მეგზურია. ყოველდღე ხუთიდან ათ წუთამდე: ერთი პროფესიული იდეა, მოკლე დავალებები, კლასის სიმულაციები და ერთი პრაქტიკული ნაბიჯი შენი კლასისთვის.', ok: true, body: <div className="trio">{['დამეხმარე', 'მასწავლე', 'გამაძლიერე'].map((w, i) => <div key={w} className={'tri' + (i === 1 ? ' on' : '')} style={{ animationDelay: i * .4 + 's' }}><LeafMark size={i === 1 ? 64 : 48} /><span>{w}</span></div>)}</div> },
    { key: 'dir', t: 'შენი მიმართულება', d: 'მიმართულება განსაზღვრავს, რომელ ბილიკს ნახავ.', ok: true, body: <DirectionPicker value={p.direction} onChange={direction => set({ direction })} /> },
    { key: 'role', t: 'შენი პროფესიული როლი', d: 'როლის მიხედვით ბილიკს დამატებითი მოდულები ემატება.', ok: true, body: <RolePicker value={p.role} onChange={role => set({ role, levels: role === 'primary' && !p.levels.length ? ['primary'] : p.levels })} /> },
    { key: 'subj', t: 'რომელ საგანს ასწავლი?', d: 'შეგიძლია რამდენიმე აირჩიო. პირველი არჩეული ძირითადი საგანი იქნება.', ok: p.role !== 'subject' || p.subjects.length > 0, body: <SubjectPicker p={p} set={set} /> },
    { key: 'lvl', t: 'რომელ საფეხურზე მუშაობ?', d: special ? 'მასალის მაგალითები საფეხურის მიხედვით შეირჩევა.' : 'საგნობრივი ცოდნის მოდულები საფეხურის მიხედვით შეირჩევა.', ok: p.levels.length > 0, body: <LevelPicker value={p.levels} onChange={levels => set({ levels })} /> },
    { key: 'mode', t: 'რა გინდა, რომ ისწავლო?', d: 'საერთო პედაგოგიური ბირთვი ყველასთვის ხელმისაწვდომია. რეჟიმს ნებისმიერ დროს შეცვლი პროფილში.', ok: true, body: <ModePicker value={p.mode} onChange={mode => set({ mode })} /> },
    { key: 'exp', t: 'რამდენი ხანია ასწავლი?', d: 'გამოცდილება განსაზღვრავს, რა სიღრმიდან დაიწყება შენი გზა.', ok: true, body: <ExpPicker value={p.exp} onChange={exp => set({ exp })} /> },
    { key: 'self', t: 'როგორ აფასებ საკუთარ კომპეტენციას?', d: 'შეაფასე თითოეული სფერო. სწორი ან არასწორი პასუხი არ არსებობს: შენი გზა სუსტ სფეროებს წინ წამოწევს და ძლიერებში ღრმა საკითხებით დაიწყება.', ok: rated(p), body: <SelfPicker p={p} set={set} /> },
    { key: 'path', t: abit ? 'შენი გზა: აბიტურიენტის გზა' : 'შენი გზა: ' + expOf(p).path, d: abit ? 'სამი ეტაპი სექტემბრიდან ივლისამდე: სისტემა და გეგმა, როგორ ვისწავლოთ, გამოცდისთვის მზადყოფნა. ყოველდღე ხუთიდან ათ წუთამდე.' : 'საერთო პედაგოგიური ბირთვი, მორგებული შენს გამოცდილებასა და თვითშეფასებაზე. გზას ნებისმიერ დროს შეცვლი პროფილში.', ok: true, body: <PathSummary p={p} /> },
    { key: 'goal', t: 'დღის მიზანი', d: 'ერთი გაკვეთილი დაახლოებით ათ შუქს გაძლევს. შუქით სერიას იცავ, ენერგიას აღიდგენ და მინიშნებებს იღებ.', ok: true, body: <GoalPicker value={p.goal} onChange={goal => set({ goal })} /> },
  ];
  const steps = abit ? all.filter(s => ['hello', 'dir', 'path', 'goal'].includes(s.key)) : special ? all.filter(s => ['hello', 'dir', 'exp', 'self', 'path', 'goal'].includes(s.key)) : all.filter(s => ['hello', 'dir', 'exp', 'self', 'path', 'goal'].includes(s.key) || (SUBJECTS_ON && !['exp', 'self', 'path'].includes(s.key)));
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
  const seq = SEQUENCE[p.direction];
  return <div className="psum">
    {seq.map((st, si) => { const its = path.filter(i => i.stage === si), mods = new Set(its.map(i => i.m.id)).size;
      return <div key={si} className="psrow"><i style={{ background: ['#7fd1ae', '#ffcf85', '#c9a3e6'][si] }} aria-hidden="true" /><span><b>ეტაპი {si + 1}: {st.title}</b>
        <em>{mods ? `${mods} მოდული · ${its.length} გაკვეთილი` : 'შენი გამოცდილებით გამოტოვებულია'}</em></span></div>; })}
    <p className="mut small">მოდულები და გაკვეთილები მკაცრად განსაზღვრული რიგით მიდის: ყოველი მომდევნო იხსნება წინას გავლის შემდეგ.</p>
  </div>;
}
