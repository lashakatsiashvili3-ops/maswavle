// არჩევანის ბლოკები, რომლებიც პირველ ნაბიჯებშიც და პროფილშიც გამოიყენება
import { useState } from 'react';
import { CATALOG, LEVEL_NAMES } from '../catalog';
import { EXPS, RATINGS, areasFor } from '../path';
import type { Exp } from '../types';
import type { Direction, Level, Mode, Profile, Role } from '../types';

export const ROLES: { id: Role; title: string; desc: string }[] = [
  { id: 'subject', title: 'საგნის მასწავლებელი', desc: 'ვასწავლი ერთ ან რამდენიმე საგანს' },
  { id: 'primary', title: 'დაწყებითი კლასების მასწავლებელი', desc: 'ვასწავლი I–VI კლასებში რამდენიმე საგანს' },
  { id: 'mentor', title: 'წამყვანი ან მენტორი მასწავლებელი', desc: 'ვეხმარები კოლეგებს პროფესიულ განვითარებაში' },
];
export const DIRECTIONS: { id: Direction; title: string; desc: string }[] = [
  { id: 'general', title: 'ზოგადი განათლების მასწავლებელი', desc: 'საერთო პედაგოგიური ბირთვი ნებისმიერი საგნის მასწავლებლისთვის: დაგეგმვა, შეფასება, სწავლების სტრატეგიები, კლასის მართვა, ინკლუზია' },
  { id: 'special', title: 'სპეციალური მასწავლებელი', desc: 'ვმუშაობ სპეციალური საგანმანათლებლო საჭიროების მქონე მოსწავლეებთან: ინკლუზიური კლასი, რესურსოთახი, სპეციალური სკოლა' },
  { id: 'abit', title: 'აბიტურიენტი', desc: 'ვემზადები ერთიანი ეროვნული გამოცდებისთვის: სისტემა, მზადების გეგმა, სწავლის ხერხები, ტესტის სტრატეგიები და თავის მართვა' },
];

export function DirectionPicker({ value, onChange }: { value: Direction; onChange: (d: Direction) => void }) {
  return <div className="choices">{DIRECTIONS.map(r =>
    <button key={r.id} className={'choice' + (value === r.id ? ' on' : '')} aria-pressed={value === r.id} onClick={() => onChange(r.id)}>
      <i className="radio" /><span className="ct"><b>{r.title}</b><span>{r.desc}</span></span></button>)}</div>;
}

export const MODES: { id: Mode; title: string; desc: string }[] = [
  { id: 'both', title: 'ორივე ერთად', desc: 'როგორ ვასწავლოთ და რა ვასწავლოთ — მონაცვლეობით' },
  { id: 'did', title: 'საგნის დიდაქტიკა', desc: 'როგორ ვასწავლოთ საგანი: მეთოდები, მოსწავლის მცდარი წარმოდგენები, შეფასება' },
  { id: 'know', title: 'საგნობრივი ცოდნა', desc: 'რა ვასწავლოთ: საგნის შინაარსის გაღრმავება და განახლება' },
];
export const GOALS: [number, string][] = [[10, 'მსუბუქი'], [20, 'ჩვეულებრივი'], [30, 'სერიოზული'], [50, 'ინტენსიური']];

export function RolePicker({ value, onChange }: { value: Role; onChange: (r: Role) => void }) {
  return <div className="choices">{ROLES.map(r =>
    <button key={r.id} className={'choice' + (value === r.id ? ' on' : '')} aria-pressed={value === r.id} onClick={() => onChange(r.id)}>
      <i className="radio" /><span className="ct"><b>{r.title}</b><span>{r.desc}</span></span></button>)}</div>;
}

export function SubjectPicker({ p, set }: { p: Profile; set: (x: Partial<Profile>) => void }) {
  const [q, setQ] = useState('');
  const list = CATALOG.subjects.filter(s => s.name.toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (id: string) => {
    const has = p.subjects.includes(id);
    const subjects = has ? p.subjects.filter(x => x !== id) : [...p.subjects, id];
    const main = has ? (p.main === id ? subjects[0] ?? null : p.main) : (p.main ?? id);
    set({ subjects, main });
  };
  return <div>
    <input className="search" type="search" placeholder="მოძებნე საგანი" value={q} onChange={e => setQ(e.target.value)} aria-label="საგნის ძიება" />
    <div className="chips">{list.map(s => {
      const on = p.subjects.includes(s.id);
      return <div key={s.id} className={'chip-s' + (on ? ' on' : '')}>
        <button className="chip-main" aria-pressed={on} onClick={() => toggle(s.id)}><i className="box" /><span className="ct"><b>{s.name}</b><span>{s.grades}</span></span></button>
        {on && p.subjects.length > 1 && <button className={'chip-star' + (p.main === s.id ? ' on' : '')} onClick={() => set({ main: s.id })} aria-label="ძირითად საგნად მონიშვნა" title="ძირითადი საგანი">{p.main === s.id ? 'ძირითადი' : 'ძირითადად'}</button>}
      </div>;
    })}</div>
  </div>;
}

export function LevelPicker({ value, onChange }: { value: Level[]; onChange: (l: Level[]) => void }) {
  const all: Level[] = ['primary', 'basic', 'secondary'];
  return <div className="choices row3">{all.map(l => {
    const on = value.includes(l);
    return <button key={l} className={'choice' + (on ? ' on' : '')} aria-pressed={on}
      onClick={() => onChange(on ? value.filter(x => x !== l) : [...value, l])}><i className="box" /><span className="ct"><b>{LEVEL_NAMES[l]}</b></span></button>;
  })}</div>;
}

export function ModePicker({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  return <div className="choices">{MODES.map(m =>
    <button key={m.id} className={'choice' + (value === m.id ? ' on' : '')} aria-pressed={value === m.id} onClick={() => onChange(m.id)}>
      <i className="radio" /><span className="ct"><b>{m.title}</b><span>{m.desc}</span></span></button>)}</div>;
}

export function GoalPicker({ value, onChange }: { value: number; onChange: (g: number) => void }) {
  return <div className="choices row4">{GOALS.map(([g, t]) =>
    <button key={g} className={'choice' + (value === g ? ' on' : '')} aria-pressed={value === g} onClick={() => onChange(g)}>
      <i className="radio" /><span className="ct"><b>{t}</b><span>{g} შუქი დღეში</span></span></button>)}</div>;
}

export function ExpPicker({ value, onChange }: { value: Exp; onChange: (e: Exp) => void }) {
  return <div className="choices row4">{EXPS.map(e =>
    <button key={e.id} className={'choice' + (value === e.id ? ' on' : '')} aria-pressed={value === e.id} onClick={() => onChange(e.id)}>
      <i className="radio" /><span className="ct"><b>{e.title}</b><span>{e.path}</span></span></button>)}</div>;
}

// თვითშეფასება სფეროების მიხედვით: 1–4 შკალა
export function SelfPicker({ p, set }: { p: Profile; set: (x: Partial<Profile>) => void }) {
  return <div className="selfs">{areasFor(p).map(a => <div key={a.id} className="selfrow">
    <div className="selfh"><i style={{ background: a.color }} aria-hidden="true" /><div><b>{a.title}</b><span className="mut small">{a.desc}</span></div></div>
    <div className="seg2" role="group" aria-label={a.title}>{RATINGS.map(([v, t, d]) =>
      <button key={v} title={d} aria-pressed={p.self[a.id] === v} className={p.self[a.id] === v ? 'on' : ''} onClick={() => set({ self: { ...p.self, [a.id]: v } })}>{t}</button>)}</div>
  </div>)}</div>;
}
