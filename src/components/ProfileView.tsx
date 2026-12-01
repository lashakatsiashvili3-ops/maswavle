import { useState } from 'react';
import type { AppState, Profile } from '../types';
import { readyCount, subjectById, SUBJECTS_ON, totalCount } from '../catalog';
import { BADGES, earned } from '../state';
import type { SyncStatus } from '../storage';
import { Milestone } from './Icons';
import { balance, levelOf } from '../fun';
import { floorsOf } from '../path';
import { School } from './Icons';
import { areasFor, expOf, RATINGS } from '../path';
import AccountBox from './AccountBox';
import type { Account, AccountInfo } from '../account';
import { DIRECTIONS, DirectionPicker, ExpPicker, SelfPicker, GoalPicker, LevelPicker, ModePicker, ROLES, RolePicker, SubjectPicker } from './Settings';

interface Props { state: AppState; update: (f: (s: AppState) => AppState) => void; sync: SyncStatus; acc: AccountInfo; account: Account | null; reset: () => void; toast: (m: string) => void }
const SYNC: Record<SyncStatus, string> = { local: 'პროგრესი ინახება ამ მოწყობილობაზე', connecting: 'ღრუბელთან დაკავშირება…', cloud: 'პროგრესი სინქრონიზებულია ღრუბელთან', error: 'სინქრონიზაცია ვერ მოხერხდა; პროგრესი ინახება ამ მოწყობილობაზე' };

export default function ProfileView({ state, update, sync, acc, account, reset, toast }: Props) {
  const p = state.profile!;
  const [edit, setEdit] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const setP = (x: Partial<Profile>) => update(s => ({ ...s, profile: { ...s.profile!, ...x } }));
  const e = earned(state);
  const tried = state.journal.filter(j => j.tried).length;
  const doneN = Object.keys(state.done).length;

  const special = p.direction === 'special';
  const rows0: [string, string, string][] = [
    ['dir', 'მიმართულება', DIRECTIONS.find(d => d.id === p.direction)?.title || ''],
    ['role', 'როლი', ROLES.find(r => r.id === p.role)?.title || ''],
    ['subjects', 'საგნები', p.subjects.map(id => subjectById(id)?.name + (id === p.main && p.subjects.length > 1 ? ' (ძირითადი)' : '')).join(', ') || 'არ არის არჩეული'],
    ['levels', 'საფეხური', p.levels.map(l => ({ primary: 'დაწყებითი', basic: 'საბაზო', secondary: 'საშუალო' }[l])).join(', ')],
    ['mode', 'ბილიკის რეჟიმი', { both: 'ორივე ერთად', did: 'საგნის დიდაქტიკა', know: 'საგნობრივი ცოდნა' }[p.mode]],
    ['exp', 'სამუშაო გამოცდილება', expOf(p).title + ' · გზა „' + expOf(p).path + '“'],
    ['self', 'კომპეტენციის თვითშეფასება', areasFor(p).every(a => p.self[a.id]) ? 'შევსებულია' : 'შესავსებია'],
    ['goal', 'დღის მიზანი', p.goal + ' შუქი'],
  ];
  const rows = rows0.filter(r => ['dir', 'exp', 'self', 'goal'].includes(r[0]) || (!special && SUBJECTS_ON && r[0] !== 'levels'));

  return <div>
    <h1 className="pg">ჩემი პროფილი</h1>
    {(() => { const L = levelOf(state.xp); return <div className="panel lvlp">
      <div className="rw-lvl-h"><b>{L.title}</b><span className="mut small">{L.to === null ? 'უმაღლესი დონე' : `შემდეგ დონემდე ${L.left} შუქი`}</span></div>
      <div className="rw-bar" aria-hidden="true"><i style={{ ['--from' as any]: '0%', ['--to' as any]: L.pct * 100 + '%' }} /></div>
    </div>; })()}
    <div className="grid">
      <div className="tile"><b>{doneN}</b><span>ანთებული ფანჯარა სკოლაში</span></div>
      <div className="tile"><b>{balance(state)}</b><span>შუქი (სულ დაგროვებული: {state.xp})</span></div>
      <div className="tile"><b>{state.streak}</b><span>დღე ზედიზედ (საუკეთესო: {state.best})</span></div>
      <div className="tile"><b>{state.perfect}</b><span>უშეცდომო გაკვეთილი</span></div>
      <div className="tile"><b>{tried}</b><span>კლასში გამოცდილი გამოწვევა</span></div>
      <div className="tile"><b>{state.cb ?? 0}</b><span>საუკეთესო: სწორი პასუხები ზედიზედ</span></div>
      <div className="tile"><b>{state.rb ?? 0}</b><span>საუკეთესო შედეგი სწრაფ რაუნდში</span></div>
    </div>

    <h2 className="sec">პარამეტრები</h2>
    <div className="panel settings">{rows.map(([k, t, v]) => <div key={k} className="setrow">
      <div><span className="small mut">{t}</span><b>{v}</b></div>
      <button className="btn quiet sm" onClick={() => setEdit(edit === k ? null : k)}>{edit === k ? 'დახურვა' : 'შეცვლა'}</button>
      {edit === k && <div className="setedit">
        {k === 'dir' && <DirectionPicker value={p.direction} onChange={direction => setP({ direction })} />}
        {k === 'role' && <RolePicker value={p.role} onChange={role => setP({ role })} />}
        {k === 'subjects' && <SubjectPicker p={p} set={setP} />}
        {k === 'levels' && <LevelPicker value={p.levels} onChange={levels => levels.length ? setP({ levels }) : toast('მინიმუმ ერთი საფეხური უნდა იყოს არჩეული')} />}
        {k === 'mode' && <ModePicker value={p.mode} onChange={mode => setP({ mode })} />}
        {k === 'exp' && <ExpPicker value={p.exp} onChange={exp => setP({ exp })} />}
        {k === 'self' && <SelfPicker p={p} set={setP} />}
        {k === 'goal' && <GoalPicker value={p.goal} onChange={goal => setP({ goal })} />}
      </div>}
    </div>)}
      <label className="chx"><input type="checkbox" checked={state.sound !== false} onChange={ev => update(s => ({ ...s, sound: ev.target.checked }))} /> ხმოვანი ეფექტები</label>
      <label className="chx"><input type="checkbox" checked={p.unlockAll} onChange={ev => setP({ unlockAll: ev.target.checked })} /> მოდულის შიგნით გაკვეთილების თავისუფალი თანმიმდევრობა</label>
    </div>

    {!special && SUBJECTS_ON && p.subjects.length > 0 && <><h2 className="sec">საგნების ბილიკები</h2>
      <div className="panel">{p.subjects.map(id => { const s = subjectById(id)!; const mods = [...s.did, ...s.know]; const r = readyCount(mods), t = totalCount(mods);
        return <div className="ur" key={id}><span>{s.name}</span><span className="mut tr">{r} / {t} მზა</span><div className="bar"><i style={{ width: (t ? r / t * 100 : 0) + '%' }} /></div></div>; })}
        <p className="small mut">საგნობრივი ბილიკების სტრუქტურა მზადაა; გაკვეთილები ეტაპობრივად ემატება.</p></div></>}

    <h2 className="sec">კომპეტენციის პროფილი</h2>
    <div className="panel"><div className="school-wrap"><School floors={floorsOf(p, state)} size={300} /><p className="small mut">შენი სკოლა: ყოველი სართული ერთი სფეროა. სფეროს გაკვეთილების გავლასთან ერთად მისი ფანჯრები ინთება.</p></div>{areasFor(p).map(a => { const ids = [...a.a, ...a.b, ...a.c]; const d = ids.filter(i => state.done[i]).length;
      return <div className="ur" key={a.id}><span><i className="dot" style={{ background: a.color }} aria-hidden="true" />{a.title}</span><span className="mut tr">{RATINGS.find(r => r[0] === p.self[a.id])?.[1] ?? 'შეუფასებელი'} · {d} / {ids.length}</span><div className="bar"><i style={{ width: (d / ids.length * 100) + '%' }} /></div></div>; })}</div>

    <h2 className="sec">ეტაპები ({e.length} / {BADGES.length})</h2>
    <div className="badges">{BADGES.map(b => <div key={b.id} className={'bd' + (e.includes(b.id) ? '' : ' no')}><Milestone on={e.includes(b.id)} /><div><b>{b.title}</b><span>{b.desc}</span></div></div>)}</div>

    <h2 className="sec">ანგარიში</h2>
    <div className="panel"><AccountBox acc={acc} account={account} /></div>

    <h2 className="sec">მონაცემები</h2>
    <div className="panel"><p>{acc.status === 'off' ? SYNC[sync] : acc.email ? 'პროგრესი ინახება ანგარიშში და ამ მოწყობილობაზე.' : SYNC.local}</p>
      <button className="btn quiet sm" onClick={() => setConfirm(true)}>პროგრესის განულება</button></div>

    {confirm && <div className="modal" onClick={ev => { if (ev.target === ev.currentTarget) setConfirm(false); }}><div className="panel">
      <h3>პროგრესის განულება</h3><p className="mut">წაიშლება პროფილი, ქულები, სერია, დასრულებული გაკვეთილები და ჟურნალი. ამის დაბრუნება შეუძლებელია.</p>
      <div className="row"><button className="btn danger" autoFocus onClick={() => { setConfirm(false); reset(); }}>განულება</button><button className="btn quiet" onClick={() => setConfirm(false)}>გაუქმება</button></div>
    </div></div>}
  </div>;
}
