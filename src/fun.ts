// სათამაშო ფენა: დონეები, დღის ამოცანები და ზედიზედ სწორი პასუხების ბონუსი
import type { AppState } from './types';
import { today } from './state';

export const ORD = ['პირველი', 'მეორე', 'მესამე', 'მეოთხე', 'მეხუთე', 'მეექვსე', 'მეშვიდე', 'მერვე', 'მეცხრე', 'მეათე'];
const LEVELS: [number, string][] = [
  [0, 'დამწყები'], [40, 'ცნობისმოყვარე'], [100, 'მაძიებელი'], [180, 'პრაქტიკოსი'], [280, 'მკვლევარი'],
  [400, 'ოსტატი'], [550, 'ნოვატორი'], [730, 'მენტორი'], [950, 'ექსპერტი'], [1200, 'შთამაგონებელი'],
];
export interface LevelInfo { n: number; name: string; title: string; from: number; to: number | null; pct: number; left: number }
export function levelOf(xp: number): LevelInfo {
  let i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
  const from = LEVELS[i][0], to = i + 1 < LEVELS.length ? LEVELS[i + 1][0] : null;
  const pct = to === null ? 1 : (xp - from) / (to - from);
  return { n: i + 1, name: LEVELS[i][1], title: `${ORD[i]} დონე · ${LEVELS[i][1]}`, from, to, pct, left: to === null ? 0 : to - xp };
}
export const nextLevelName = (n: number) => n < LEVELS.length ? `${ORD[n]} დონე` : '';

// ზედიზედ სწორი პასუხების ბონუსი: სამიდან იწყება, მაქსიმუმ ათი ქულა
export const comboBonus = (maxCombo: number) => maxCombo >= 3 ? Math.min(10, maxCombo - 2) : 0;

// დღის ამოცანები
export type QuestId = 'lessons2' | 'combo5' | 'journal1' | 'round1' | 'perfect1' | 'practice1' | 'sim1';
export interface Quest { id: QuestId; title: string; target: number; icon: 'book' | 'bolt' | 'pen' | 'timer' | 'star' | 'repeat' | 'class' }
export const QUESTS: Record<QuestId, Quest> = {
  lessons2: { id: 'lessons2', title: 'გაიარე ორი გაკვეთილი', target: 2, icon: 'book' },
  combo5: { id: 'combo5', title: 'ხუთი სწორი პასუხი ზედიზედ', target: 5, icon: 'bolt' },
  journal1: { id: 'journal1', title: 'შეინახე ერთი გამოწვევა ჟურნალში', target: 1, icon: 'pen' },
  round1: { id: 'round1', title: 'გაიარე ერთი სწრაფი რაუნდი', target: 1, icon: 'timer' },
  perfect1: { id: 'perfect1', title: 'გაიარე გაკვეთილი შეცდომის გარეშე', target: 1, icon: 'star' },
  practice1: { id: 'practice1', title: 'გაიარე ერთი ვარჯიში', target: 1, icon: 'repeat' },
  sim1: { id: 'sim1', title: 'გაიარე ერთი კლასის სიმულაცია', target: 1, icon: 'class' },
};
export const GIFT = 50;
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

// დღის სამი ამოცანა: პირველი ყოველთვის გაკვეთილებს ეხება, დანარჩენი ორი თარიღით ირჩევა
export function questsFor(day: string, simsOn: boolean): QuestId[] {
  const pool: QuestId[] = ['combo5', 'journal1', 'round1', 'perfect1', 'practice1'];
  if (simsOn) pool.push('sim1');
  const h = hash(day); const a = pool[h % pool.length]; const rest = pool.filter(x => x !== a);
  return ['lessons2', a, rest[(h >>> 4) % rest.length]];
}
export function questState(s: AppState) {
  const day = today();
  const q = s.q && s.q.day === day ? s.q : { day, p: {}, got: false };
  return q;
}
export function questView(s: AppState, simsOn: boolean) {
  const q = questState(s);
  const list = questsFor(q.day, simsOn).map(id => { const d = QUESTS[id]; const v = Math.min(d.target, q.p[id] ?? 0); return { ...d, v, ok: v >= d.target }; });
  return { list, done: list.filter(x => x.ok).length, all: list.every(x => x.ok), got: q.got };
}
// ამოცანის პროგრესის განახლება: add — დამატება, max — საუკეთესო მნიშვნელობა
export function bump(s: AppState, id: QuestId, v: number, mode: 'add' | 'max' = 'add'): AppState {
  const q = questState(s); const cur = q.p[id] ?? 0;
  const nv = mode === 'add' ? cur + v : Math.max(cur, v);
  return nv === cur && s.q === q ? s : { ...s, q: { ...q, p: { ...q.p, [id]: nv } } };
}

// შუქი: დაგროვებული (xp) ზრდის დონეს, ბალანსი კი იხარჯება
export const COST = { chapter: 40, freeze: 50, energy: 20, hint: 5 } as const;
export const balance = (s: AppState) => s.xp - (s.spent ?? 0);
export const spend = (s: AppState, n: number): AppState => ({ ...s, spent: (s.spent ?? 0) + n });
