import { useState } from 'react';
import type { AppState, Profile } from '../types';
import { CATALOG, readyCount, subjectById, totalCount } from '../catalog';
import { BADGES, earned } from '../state';
import type { SyncStatus } from '../storage';
import { Medal } from './Icons';
import { GoalPicker, LevelPicker, ModePicker, ROLES, RolePicker, SubjectPicker } from './Settings';

interface Props { state: AppState; update: (f: (s: AppState) => AppState) => void; sync: SyncStatus; reset: () => void; toast: (m: string) => void }
const SYNC: Record<SyncStatus, string> = { local: 'პროგრესი ინახება ამ მოწყობილობაზე', connecting: 'ღრუბელთან დაკავშირება…', cloud: 'პროგრესი სინქრონიზებულია ღრუბელთან', error: 'სინქრონიზაცია ვერ მოხერხდა; პროგრესი ინახება ამ მოწყობილობაზე' };

export default function ProfileView({ state, update, sync, reset, toast }: Props) {
  const p = state.profile!;
  const [edit, setEdit] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const setP = (x: Partial<Profile>) => update(s => ({ ...s, profile: { ...s.profile!, ...x } }));
  const e = earned(state);
  const tried = state.journal.filter(j => j.tried).length;
  const coreReady = readyCount(CATALOG.core.modules);
  const coreDone = CATALOG.core.modules.flatMap(m => m.lessons).filter(l => state.done[l.id]).length;

  const rows: [string, string, string][] = [
    ['role', 'როლი', ROLES.find(r => r.id === p.role)?.title || ''],
    ['subjects', 'საგნები', p.subjects.map(id => subjectById(id)?.name + (id === p.main && p.subjects.length > 1 ? ' (ძირითადი)' : '')).join(', ') || 'არ არის არჩეული'],
    ['levels', 'საფეხური', p.levels.map(l => ({ primary: 'დაწყებითი', basic: 'საბაზო', secondary: 'საშუალო' }[l])).join(', ')],
    ['mode', 'ბილიკის რეჟიმი', { both: 'ორივე ერთად', did: 'საგნის დიდაქტიკა', know: 'საგნობრივი ცოდნა' }[p.mode]],
    ['goal', 'დღის მიზანი', p.goal + ' XP'],
  ];

  return <div>
    <h1 className="pg">ჩემი პროფილი</h1>
    <div className="grid">
      <div className="tile card"><b>{state.xp}</b><span>სულ XP</span></div>
      <div className="tile card"><b>{state.streak}</b><span>დღიანი სერია</span></div>
      <div className="tile card"><b>{coreDone} / {coreReady}</b><span>ბირთვის მზა გაკვეთილი</span></div>
      <div className="tile card"><b>{state.perfect}</b><span>უშეცდომო გაკვეთილი</span></div>
      <div className="tile card"><b>{tried}</b><span>კლასში გამოცდილი</span></div>
    </div>

    <h2 className="sec">პარამეტრები</h2>
    <div className="card settings">{rows.map(([k, t, v]) => <div key={k} className="setrow">
      <div><span className="small mut">{t}</span><b>{v}</b></div>
      <button className="btn ghost sm" onClick={() => setEdit(edit === k ? null : k)}>{edit === k ? 'დახურვა' : 'შეცვლა'}</button>
      {edit === k && <div className="setedit">
        {k === 'role' && <RolePicker value={p.role} onChange={role => setP({ role })} />}
        {k === 'subjects' && <SubjectPicker p={p} set={setP} />}
        {k === 'levels' && <LevelPicker value={p.levels} onChange={levels => levels.length ? setP({ levels }) : toast('მინიმუმ ერთი საფეხური უნდა იყოს არჩეული')} />}
        {k === 'mode' && <ModePicker value={p.mode} onChange={mode => setP({ mode })} />}
        {k === 'goal' && <GoalPicker value={p.goal} onChange={goal => setP({ goal })} />}
      </div>}
    </div>)}
      <label className="chx"><input type="checkbox" checked={p.unlockAll} onChange={ev => setP({ unlockAll: ev.target.checked })} /> ყველა მზა გაკვეთილის გახსნა თანმიმდევრობის გარეშე</label>
    </div>

    {p.subjects.length > 0 && <><h2 className="sec">საგნების ბილიკები</h2>
      <div className="card">{p.subjects.map(id => { const s = subjectById(id)!; const mods = [...s.did, ...s.know]; const r = readyCount(mods), t = totalCount(mods);
        return <div className="ur" key={id}><span>{s.name}</span><span className="mut tr">{r} / {t} მზა</span><div className="bar"><i style={{ width: (t ? r / t * 100 : 0) + '%' }} /></div></div>; })}
        <p className="small mut">საგნობრივი ბილიკების სტრუქტურა მზადაა; გაკვეთილები ეტაპობრივად ემატება.</p></div></>}

    <h2 className="sec">ჯილდოები ({e.length} / {BADGES.length})</h2>
    <div className="badges">{BADGES.map(b => <div key={b.id} className={'bd' + (e.includes(b.id) ? '' : ' no')}><Medal color={b.color} /><b>{b.title}</b><span>{b.desc}</span></div>)}</div>

    <h2 className="sec">მონაცემები</h2>
    <div className="card"><p>{SYNC[sync]}</p>
      <button className="btn ghost sm" onClick={() => setConfirm(true)}>პროგრესის განულება</button></div>

    {confirm && <div className="modal" onClick={ev => { if (ev.target === ev.currentTarget) setConfirm(false); }}><div className="card">
      <h3>პროგრესის განულება</h3><p className="mut">წაიშლება პროფილი, ქულები, სერია, დასრულებული გაკვეთილები და ჟურნალი. ამის დაბრუნება შეუძლებელია.</p>
      <div className="row"><button className="btn red" autoFocus onClick={() => { setConfirm(false); reset(); }}>განულება</button><button className="btn ghost" onClick={() => setConfirm(false)}>გაუქმება</button></div>
    </div></div>}
  </div>;
}
