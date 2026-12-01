import type { AppState } from './types';
import { allModules, hasContent } from './catalog';

const fmt = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const today = () => fmt(new Date());
export const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return fmt(d); };

export const freshState = (): AppState => ({
  v: 1, updatedAt: Date.now(), profile: null, xp: 0, streak: 0, best: 0, last: '', hearts: 5, hDay: today(),
  tXp: 0, tDay: today(), done: {}, perfect: 0, played: 0, journal: [],
});

// დღის დასაწყისში: გულების აღდგენა, დღის ქულების განულება, გაწყვეტილი სერიის შემოწმება
export function daily(s: AppState): AppState {
  const t = today(); let n = s;
  if (s.hDay !== t) n = { ...n, hearts: 5, hDay: t };
  if (s.tDay !== t) n = { ...n, tXp: 0, tDay: t };
  if (s.last && s.last !== t && s.last !== yesterday() && s.streak) n = { ...n, streak: 0 };
  return n;
}

export const doneCount = (s: AppState) => Object.keys(s.done).length;
const readyModules = () => allModules().filter(m => m.lessons.some(l => hasContent(l.id)));

export interface Badge { id: string; title: string; desc: string; color: string; test: (s: AppState) => boolean }
export const BADGES: Badge[] = [
  { id: 'first', title: 'პირველი ფოთოლი', desc: 'პირველი გაკვეთილი', color: '#4f9a6b', test: s => doneCount(s) >= 1 },
  { id: 'perfect', title: 'უშეცდომო', desc: 'გაკვეთილი შეცდომის გარეშე', color: '#2a7fb8', test: s => s.perfect >= 1 },
  { id: 's3', title: 'სამდღიანი სერია', desc: 'სამი დღე ზედიზედ', color: '#ff8a1f', test: s => s.best >= 3 },
  { id: 's7', title: 'კვირის სერია', desc: 'შვიდი დღე ზედიზედ', color: '#e0503b', test: s => s.best >= 7 },
  { id: 'module', title: 'მოდულის დამსრულებელი', desc: 'ერთი მოდულის ყველა მზა გაკვეთილი', color: '#7a5bc4',
    test: s => readyModules().some(m => m.lessons.filter(l => hasContent(l.id)).every(l => s.done[l.id])) },
  { id: 'j3', title: 'რეფლექსიური პრაქტიკოსი', desc: 'სამი ჩანაწერი ჟურნალში', color: '#16877d', test: s => s.journal.length >= 3 },
  { id: 'tried', title: 'კლასში გამოცდილი', desc: 'სამი გამოწვევა გამოცდილი', color: '#d9822b', test: s => s.journal.filter(j => j.tried).length >= 3 },
  { id: 'reflect', title: 'ღრმა რეფლექსია', desc: 'ხუთი გამოცდილი გამოწვევა რეფლექსიით', color: '#1f5e3a', test: s => s.journal.filter(j => j.tried && j.ref.trim().length > 20).length >= 5 },
  { id: 'xp200', title: 'ორასი ქულა', desc: 'ორასი ქულა', color: '#c49a12', test: s => s.xp >= 200 },
];
export const earned = (s: AppState) => BADGES.filter(b => b.test(s)).map(b => b.id);

// ძველი პროფილის მიგრაცია: მიმართულება, როლი, გამოცდილება და თვითშეფასება
export function migrate(s: AppState): AppState {
  const p = s.profile as any;
  if (!p) return s;
  let q = p;
  if (!q.direction) { const special = q.role === 'special'; q = { ...q, direction: special ? 'special' : 'general', role: special ? 'subject' : q.role }; }
  if (!q.exp) q = { ...q, exp: 'e1', self: q.self || {} };
  return q === p ? s : { ...s, profile: q };
}
