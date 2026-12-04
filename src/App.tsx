import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppState, LessonRef, Module, Profile } from './types';
import { CloudSync, clearLocal, loadLocal, saveLocal } from './storage';
import type { SyncStatus } from './storage';
import { Account } from './account';
import type { AccountInfo } from './account';
import { accountsEnabled } from './config';
import { daily, freshState, migrate } from './state';
import { LESSONS } from './catalog';
import { setSound } from './sound';
import Onboarding from './components/Onboarding';
import PathView from './components/PathView';
import Journal from './components/Journal';
import ProfileView from './components/ProfileView';
import Lesson from './components/Lesson';
import type { LessonRun } from './components/Lesson';
import Round from './components/Round';
import Sim from './components/Sim';
import type { Sim as SimT } from './content/sims';
import type { RoundCard } from './components/Round';
import { buildPath } from './path';
import { GIFT, questState, questView } from './fun';
import { sfx } from './sound';
import Light from './components/Light';
import { balance } from './fun';
import { BookIcon, DaysIcon, Energy, HomeIcon, LeafIcon, LeafMark, UserIcon } from './components/Icons';

type View = 'path' | 'journal' | 'profile';
const NAV: [View, string, () => React.JSX.Element][] = [['path', 'მთავარი', HomeIcon], ['journal', 'ჟურნალი', BookIcon], ['profile', 'პროფილი', UserIcon]];
const viewFromHash = (): View => { const h = location.hash.slice(1); return (['path', 'journal', 'profile'] as string[]).includes(h) ? h as View : 'path'; };
const shuffle = <T,>(a: T[]): T[] => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export default function App() {
  const [state, setState] = useState<AppState>(() => daily(migrate(loadLocal() || freshState())));
  const [view, setView] = useState<View>(viewFromHash);
  const [run, setRun] = useState<LessonRun | null>(null);
  const [round, setRound] = useState<{ cards: RoundCard[]; stop?: string } | null>(null);
  const [light, setLight] = useState(false);
  const [sim, setSim] = useState<{ s: SimT; color: string } | null>(null);
  const [subject, setSubject] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [sync, setSync] = useState<SyncStatus>('local');
  const cloud = useRef<CloudSync | null>(null);
  const account = useRef<Account | null>(null);
  const [acc, setAcc] = useState<AccountInfo>({ status: 'off', email: null });
  const stateRef = useRef(state); stateRef.current = state;
  const timer = useRef<number | undefined>(undefined);

  const toast = useCallback((m: string) => { setMsg(m); clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(''), 2600); }, []);
  const update = useCallback((f: (s: AppState) => AppState) => {
    setState(s => { const n = { ...f(s), updatedAt: Date.now() }; saveLocal(n); cloud.current?.save(n); account.current?.save(n); return n; });
  }, []);

  useEffect(() => {
    if (accountsEnabled()) {
      const a = new Account(setAcc, remote => { const n = daily(migrate(remote)); saveLocal(n); setState(n); });
      account.current = a; a.init(() => stateRef.current);
      return;
    }
    const c = new CloudSync(setSync); cloud.current = c;
    c.connect().then(remote => {
      setState(local => {
        if (remote && remote.updatedAt > local.updatedAt) { const n = daily(migrate(remote)); saveLocal(n); return n; }
        c.save(local); return local;
      });
    });
  }, []);
  useEffect(() => { const h = () => setView(viewFromHash()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
  useEffect(() => { const i = window.setInterval(() => setState(s => { const n = daily(s); return n === s ? s : n; }), 60000); return () => clearInterval(i); }, []);
  useEffect(() => { setSound(state.sound !== false); }, [state.sound]);
  const go = (v: View) => { setView(v); try { history.replaceState(null, '', '#' + v); } catch { /* ignore */ } window.scrollTo(0, 0); };

  // შიდა შემოწმების რეჟიმი: ?lab=mt (დავალების ტიპი) ან ?lab=card — ერთი ტიპის დავალებები პირდაპირ
  useEffect(() => {
    const k = new URLSearchParams(location.search).get('lab'); if (!k || !state.profile) return;
    const all = Object.entries(LESSONS);
    if (k === 'card') { const [id, c] = all.find(([, c]) => c.card) || all[0]; setRun({ id, title: 'ლაბორატორია', content: c, practice: false }); return; }
    const ex = all.flatMap(([, c]) => c.ex.filter(x => x.k === k)).slice(0, 5);
    if (ex.length) setRun({ id: null, title: 'ლაბორატორია', content: { ex }, practice: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const p = state.profile;
  const subj = subject && p?.subjects.includes(subject) ? subject : p?.main ?? null;
  if (!p) return <Onboarding acc={acc} account={account.current} onDone={(prof: Profile) => update(s => ({ ...s, profile: prof }))} />;

  const openLesson = (_m: Module, l: LessonRef) => {
    const content = LESSONS[l.id]; if (!content) return;
    if (state.hearts <= 0) { toast('ენერგია ამოიწურა. გაიარე ვარჯიში ან დაბრუნდი ხვალ.'); return; }
    setRun({ id: l.id, title: l.title, content, practice: false });
  };
  const practice = () => {
    const pool = Object.keys(state.done).filter(id => LESSONS[id]).flatMap(id => LESSONS[id].ex);
    if (!pool.length) { toast('ვარჯიში გაიხსნება პირველი გაკვეთილის შემდეგ'); return; }
    setRun({ id: null, title: 'ვარჯიში', content: { ex: shuffle(pool).slice(0, 6) }, practice: true });
  };
  // სწრაფი რაუნდი: ჯერ გავლილი გაკვეთილების დებულებები, შემდეგ გზის მომდევნო გაკვეთილებისა
  const quick = () => {
    const ids = buildPath(p).map(i => i.id);
    const tf = (id: string) => (LESSONS[id]?.ex || []).flatMap(x => x.k === 'tf' ? [{ q: x.q, a: x.a, e: x.e }] : []);
    const doneIds = ids.filter(id => state.done[id]), rest = ids.filter(id => !state.done[id]);
    let pool = shuffle(doneIds.flatMap(tf));
    if (pool.length < 15) pool = pool.concat(rest.flatMap(tf).slice(0, 15 - pool.length));
    if (pool.length < 5) { toast('სწრაფი რაუნდისთვის ჯერ საკმარისი დებულება არ არის'); return; }
    setRound({ cards: shuffle(pool).slice(0, 15) });
  };
  // გზის სწრაფი რაუნდი: ბოლო მონაკვეთის გაკვეთილების დებულებები, საჭიროებისამებრ სხვა გავლილებითაც
  const quickStop = (id: string, ids: string[]) => {
    const tf = (x: string) => (LESSONS[x]?.ex || []).flatMap((e, i) => e.k === 'tf' ? [{ q: e.q, a: e.a, e: e.e, ref: x + '#' + i }] : []);
    let pool = shuffle(ids.flatMap(tf));
    if (pool.length < 10) pool = pool.concat(shuffle(Object.keys(state.done).filter(x => !ids.includes(x)).flatMap(tf)).slice(0, 10 - pool.length));
    if (pool.length < 4) { toast('რაუნდისთვის ჯერ საკმარისი დებულება არ არის'); return; }
    setRound({ cards: shuffle(pool).slice(0, 10), stop: id });
  };
  // შეცდომების გამოსწორება: შეცდომით შესრულებული დავალებები თავიდან; ყველა სწორად უნდა შესრულდეს
  const fixStop = (id: string, refs: string[], title: string) => {
    const items = refs.flatMap(r => { const [l, i] = r.split('#'); const e = LESSONS[l]?.ex[+i]; return e ? [{ e, r }] : []; });
    if (!items.length) { update(s => ({ ...s, fix: { ...(s.fix || {}), [id]: 1 } })); return; }
    const mix = shuffle(items);
    setRun({ id: null, title, content: { ex: mix.map(x => x.e) }, refs: mix.map(x => x.r), practice: true, fix: id });
  };
  const openGift = () => {
    const qv = questView(state, true);
    if (!qv.all || qv.got) return;
    sfx.gift();
    update(s => ({ ...s, xp: s.xp + GIFT, tXp: s.tXp + GIFT, gifts: (s.gifts ?? 0) + 1, q: { ...questState(s), got: true } }));
    toast(`საჩუქარი გაიხსნა: ${GIFT} შუქი`);
  };
  const reset = () => { clearLocal(); const f = freshState(); setState(f); cloud.current?.save(f); account.current?.save(f); go('path'); toast('პროგრესი განულდა'); };

  return <div className="app">
    <header className="top">
      <div className="top-in">
        <div className="brand"><LeafMark /><span className="bn">მასწავლე</span>{p.direction === 'special' && <em className="tag">სპეციალური მასწავლებელი</em>}{p.direction === 'abit' && <em className="tag">აბიტურიენტი</em>}</div>
        <nav className="tabs" aria-label="მთავარი მენიუ">{NAV.map(([v, t, Ic]) => <button key={v} className={view === v ? 'on' : ''} aria-current={view === v ? 'page' : undefined} onClick={() => go(v)}><Ic /><span>{t}</span></button>)}</nav>
        <div className="stats-top">
          <button className="lightbtn" onClick={() => setLight(true)} aria-label={`შუქი: ${balance(state)}. რისთვის მჭირდება?`}><LeafIcon /> {balance(state)}</button>
          {(state.frz ?? 0) > 0 && <span title="სერიის დაცვა" className="frz"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6z" /></svg>{state.frz}</span>}
          <span title="დღე ზედიზედ"><DaysIcon /> {state.streak}</span>
          <Energy n={state.hearts} />
        </div>
      </div>
    </header>
    <main>
      {view === 'path' && <PathView key={p.direction} state={state} subjectId={subj} setSubject={setSubject} openLesson={openLesson} practice={practice} quick={quick} quickStop={quickStop} fixStop={fixStop} openGift={openGift} openSim={(s, color) => setSim({ s, color })} update={update} toast={toast} goProfile={() => go('profile')} />}
      {view === 'journal' && <Journal state={state} update={update} toast={toast} />}
      {view === 'profile' && <ProfileView state={state} update={update} sync={sync} acc={acc} account={account.current} reset={reset} toast={toast} />}
      <p className="foot"><span className="tagline">დამეხმარე · მასწავლე · გამაძლიერე</span><br />მასწავლე · teachme · ვერსია 0.18 · {acc.status === 'synced' || sync === 'cloud' ? 'პროგრესი სინქრონიზებულია' : 'პროგრესი ინახება ამ მოწყობილობაზე'}</p>
    </main>
    <nav className="bottom" aria-label="მენიუ">{NAV.map(([v, t, Ic]) => <button key={v} className={view === v ? 'on' : ''} aria-current={view === v ? 'page' : undefined} onClick={() => go(v)}><Ic /><span>{t}</span></button>)}</nav>
    {run && <Lesson key={run.id ?? 'practice'} run={run} state={state} update={update} onClose={() => setRun(null)} toast={toast} />}
    {light && <Light state={state} update={update} toast={toast} onClose={() => setLight(false)} />}
    {sim && <Sim key={sim.s.id} sim={sim.s} color={sim.color} state={state} update={update} onClose={() => setSim(null)} />}
    {round && <Round cards={round.cards} stop={round.stop} state={state} update={update} onClose={() => setRound(null)} />}
    <div className={'toast' + (msg ? ' show' : '')} role="status">{msg}</div>
  </div>;
}
