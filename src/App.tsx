import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppState, LessonRef, Module, Profile } from './types';
import { CloudSync, clearLocal, loadLocal, saveLocal } from './storage';
import type { SyncStatus } from './storage';
import { BADGES, daily, earned, freshState, today } from './state';
import { LESSONS, findLesson } from './catalog';
import Onboarding from './components/Onboarding';
import PathView from './components/PathView';
import Journal from './components/Journal';
import ProfileView from './components/ProfileView';
import Lesson from './components/Lesson';
import type { LessonRun } from './components/Lesson';
import { BookIcon, Bolt, Flame, Heart, Mascot, Medal, PathIcon, UserIcon } from './components/Icons';

type View = 'path' | 'journal' | 'profile';
const NAV: [View, string, () => React.JSX.Element][] = [['path', 'ბილიკი', PathIcon], ['journal', 'ჟურნალი', BookIcon], ['profile', 'პროფილი', UserIcon]];
const viewFromHash = (): View => { const h = location.hash.slice(1); return (['path', 'journal', 'profile'] as string[]).includes(h) ? h as View : 'path'; };
const shuffle = <T,>(a: T[]): T[] => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export default function App() {
  const [state, setState] = useState<AppState>(() => daily(loadLocal() || freshState()));
  const [view, setView] = useState<View>(viewFromHash);
  const [run, setRun] = useState<LessonRun | null>(null);
  const [subject, setSubject] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [sync, setSync] = useState<SyncStatus>('local');
  const cloud = useRef<CloudSync | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const toast = useCallback((m: string) => { setMsg(m); clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(''), 2600); }, []);

  const update = useCallback((f: (s: AppState) => AppState) => {
    setState(s => { const n = { ...f(s), updatedAt: Date.now() }; saveLocal(n); cloud.current?.save(n); return n; });
  }, []);

  // ღრუბლოვანი სინქრონიზაცია (მხოლოდ მაშინ, როცა გვერდი ამის საშუალებას იძლევა)
  useEffect(() => {
    const c = new CloudSync(setSync); cloud.current = c;
    c.connect().then(remote => {
      setState(local => {
        if (remote && remote.updatedAt > local.updatedAt) { const n = daily(remote); saveLocal(n); return n; }
        c.save(local); return local;
      });
    });
  }, []);

  useEffect(() => { const h = () => setView(viewFromHash()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, []);
  useEffect(() => { const i = window.setInterval(() => setState(s => { const n = daily(s); return n === s ? s : n; }), 60000); return () => clearInterval(i); }, []);
  const go = (v: View) => { setView(v); try { history.replaceState(null, '', '#' + v); } catch { /* ignore */ } window.scrollTo(0, 0); };

  const p = state.profile;
  const subj = subject && p?.subjects.includes(subject) ? subject : p?.main ?? null;

  if (!p) return <Onboarding onDone={(prof: Profile) => update(s => ({ ...s, profile: prof }))} />;

  const openLesson = (_m: Module, l: LessonRef) => {
    const content = LESSONS[l.id]; if (!content) return;
    if (state.hearts <= 0) { toast('გულები ამოიწურა. გაიარე ვარჯიში ან დაბრუნდი ხვალ.'); return; }
    setRun({ id: l.id, title: l.title, content, practice: false });
  };
  const practice = () => {
    const pool = Object.keys(state.done).filter(id => LESSONS[id]).flatMap(id => LESSONS[id].ex);
    if (!pool.length) { toast('ვარჯიში გაიხსნება პირველი გაკვეთილის შემდეგ'); return; }
    setRun({ id: null, title: 'ვარჯიში', content: { ex: shuffle(pool).slice(0, 6) }, practice: true });
  };
  const reset = () => { clearLocal(); const f = freshState(); setState(f); cloud.current?.save(f); go('path'); toast('პროგრესი განულდა'); };

  const e = earned(state), nb = BADGES.find(b => !e.includes(b.id));
  const pct = Math.min(100, Math.round(state.tXp / p.goal * 100));
  const lastLesson = state.journal[0] ? findLesson(state.journal[0].lesson) : null;

  return <div className="app">
    <nav className="side" aria-label="მთავარი მენიუ">
      <div className="brand"><Mascot size={28} /><span>ზრდის ბილიკი</span></div>
      {NAV.map(([v, t, Ic]) => <button key={v} className={'nv' + (view === v ? ' on' : '')} aria-current={view === v ? 'page' : undefined} onClick={() => go(v)}><Ic /><span>{t}</span></button>)}
    </nav>
    <main>
      <div className="top"><span className="stat" title="დღეების სერია"><Flame />{state.streak}</span><span className="stat" title="სულ XP"><Bolt />{state.xp}</span><span className="stat" title="გულები"><Heart />{state.hearts}</span></div>
      {view === 'path' && <PathView state={state} subjectId={subj} setSubject={setSubject} openLesson={openLesson} practice={practice} toast={toast} />}
      {view === 'journal' && <Journal state={state} update={update} toast={toast} />}
      {view === 'profile' && <ProfileView state={state} update={update} sync={sync} reset={reset} toast={toast} />}
      <p className="foot">ზრდის ბილიკი · ვერსია 0.2 · {sync === 'cloud' ? 'პროგრესი სინქრონიზებულია' : 'პროგრესი ინახება ამ მოწყობილობაზე'}</p>
    </main>
    <aside>
      <div className="card"><h3>დღის მიზანი</h3><div className="bar"><i style={{ width: pct + '%' }} /></div><p className="small mut">{state.tXp} / {p.goal} XP{pct >= 100 ? ' — მიზანი შესრულდა!' : ''}</p></div>
      <div className="card"><h3 className="ic"><Flame size={22} /> {state.streak} დღიანი სერია</h3><p className="small mut">საუკეთესო: {state.best} დღე. {state.last === today() ? 'დღევანდელი სერია შენახულია.' : 'დღეს ერთი გაკვეთილი სერიას შეინარჩუნებს.'}</p></div>
      <div className="card"><h3>ვარჯიში</h3><p className="small mut">გავლილი მასალის შემთხვევითი დავალებები. გულები არ იკლებს, დასრულებისას ერთი გული ბრუნდება.</p><button className="btn ghost wide" onClick={practice}>ვარჯიშის დაწყება</button></div>
      {state.journal.length > 0 && <div className="card"><h3>ბოლო გამოწვევა</h3><p className="small">{state.journal[0].ch}</p><p className="small mut">{lastLesson?.l.title}{state.journal[0].tried ? ' · გამოცდილია' : ''}</p><button className="btn ghost sm" onClick={() => go('journal')}>ჟურნალი</button></div>}
      {nb && <div className="card"><h3>შემდეგი ჯილდო</h3><div className="row nowrap"><Medal color={nb.color} size={40} /><div><b>{nb.title}</b><div className="small mut">{nb.desc}</div></div></div></div>}
    </aside>
    <nav className="bottom" aria-label="მენიუ">{NAV.map(([v, t, Ic]) => <button key={v} className={'nv' + (view === v ? ' on' : '')} aria-current={view === v ? 'page' : undefined} onClick={() => go(v)}><Ic /><span>{t}</span></button>)}</nav>
    {run && <Lesson key={run.id ?? 'practice'} run={run} state={state} update={update} onClose={() => setRun(null)} toast={toast} />}
    <div className={'toast' + (msg ? ' show' : '')} role="status">{msg}</div>
  </div>;
}
