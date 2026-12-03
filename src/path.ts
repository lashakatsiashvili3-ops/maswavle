import { CATALOG, findLesson, hasContent } from './catalog';
import { SIMS } from './content/sims';
import type { Sim } from './content/sims';
import type { AppState, Area, Exp, Lvl, Module, LessonRef, Profile } from './types';

// გამოცდილების საფეხურები და მათი საწყისი გზა
export const EXPS: { id: Exp; title: string; path: string; desc: string }[] = [
  { id: 'e0', title: '0–2 წელი', path: 'პირველი ნაბიჯები', desc: 'საფუძვლები, რომლებიც პირველ წლებში ყველაზე მეტად გჭირდება' },
  { id: 'e1', title: '3–5 წელი', path: 'პრაქტიკის განმტკიცება', desc: 'საფუძვლების გამყარება და პრაქტიკის გაღრმავება' },
  { id: 'e2', title: '6–15 წელი', path: 'გაღრმავება', desc: 'პრაქტიკის გაღრმავება და ექსპერტიზის დასაწყისი' },
  { id: 'e3', title: '15 წელზე მეტი', path: 'ექსპერტიზა და მენტორობა', desc: 'ექსპერტიზა, კოლეგების მხარდაჭერა და ლიდერობა' },
];
export const RATINGS: [number, string, string][] = [
  [1, 'ახლა ვიწყებ', 'ამ სფეროში ჯერ თავს დაუცველად ვგრძნობ'],
  [2, 'საფუძვლები ვიცი', 'ძირითადს ვაკეთებ, მაგრამ ხშირად ვეჭვობ'],
  [3, 'თავდაჯერებულად ვიყენებ', 'ჩემს კლასში სტაბილურად გამომდის'],
  [4, 'სხვებსაც ვასწავლი', 'კოლეგებს ვურჩევ და ვეხმარები'],
];
export const LVL_NAMES: Record<Lvl, string> = { a: 'საფუძვლები', b: 'გაღრმავება', c: 'ექსპერტიზა' };
const LV: Lvl[] = ['a', 'b', 'c'];
// საწყისი დონე: სტრიქონი — თვითშეფასება (1–4), სვეტი — გამოცდილება (e0–e3)
const MATRIX: Lvl[][] = [['a', 'a', 'a', 'a'], ['a', 'a', 'b', 'b'], ['a', 'b', 'b', 'c'], ['b', 'b', 'c', 'c']];
export const levelFor = (exp: Exp, rating: number): Lvl => MATRIX[Math.min(4, Math.max(1, rating)) - 1][EXPS.findIndex(e => e.id === exp)];

export const areasFor = (p: Profile): Area[] => CATALOG.paths[p.direction === 'special' ? 'special' : 'general'];
export const expOf = (p: Profile) => EXPS.find(e => e.id === p.exp) || EXPS[1];
export const rated = (p: Profile) => areasFor(p).every(a => p.self[a.id] >= 1);

export interface PathItem { id: string; area: Area; lvl: Lvl; m: Module; l: LessonRef }

// გზა: სუსტი სფეროები წინ და ორმაგი წონით; თითოეულ სფეროში საწყისი დონიდან ზემოთ
export function buildPath(p: Profile): PathItem[] {
  const list = areasFor(p).map((a, i) => ({ a, r: p.self[a.id] ?? 2, i })).sort((x, y) => x.r - y.r || x.i - y.i);
  const qs = list.map(({ a, r }) => {
    const from = LV.indexOf(levelFor(p.exp, r));
    return { w: r <= 2 ? 2 : 1, q: LV.slice(from).flatMap(lv => a[lv].map(id => ({ id, area: a, lvl: lv }))) };
  });
  const out: PathItem[] = [];
  while (qs.some(x => x.q.length)) for (const x of qs) for (let k = 0; k < x.w && x.q.length; k++) {
    const it = x.q.shift()!; const f = findLesson(it.id); if (f) out.push({ ...it, ...f });
  }
  return out;
}
export const nextInPath = (path: PathItem[], st: AppState) => path.find(i => !st.done[i.id] && hasContent(i.id)) || null;

// სიუჟეტი: სასწავლო წლის თავები. სიმულაციები და სწრაფი რაუნდები ძირითადი გზის გაჩერებებია
export const CHAPTERS = ['სექტემბერი: ახალი სასწავლო წელი', 'ოქტომბერი: პირველი სირთულეები', 'ნოემბერი: შუა სემესტრი', 'დეკემბერი: შეფასების დრო', 'იანვარი: ახალი დასაწყისი', 'თებერვალი: გუნდური მუშაობა', 'მარტი: გაზაფხულის გამოწვევები', 'აპრილი: ზრდის დრო', 'მაისი: სასწავლო წლის დასასრული', 'ივნისი: შეჯამება'];
export interface Chapter { n: number; title: string; sim: Sim; area: Area; done: boolean }
export type Stop =
  | { kind: 'lesson'; it: PathItem; done: boolean }
  | { kind: 'sim'; ch: Chapter; done: boolean }
  | { kind: 'quick'; id: string; n: number; ids: string[]; done: boolean }
  | { kind: 'fix'; id: string; refs: string[]; scope: 'lesson' | 'segment'; title: string; done: boolean };

// შეცდომები: გაკვეთილში დაშვებული შეცდომები მის შემდეგ ცალკე გაჩერებად ჩნდება; ყოველი რაუნდის შემდეგ —
// მონაკვეთის შეჯამება (გაკვეთილებისა და რაუნდის ყველა შეცდომა). გზა მკაცრად თანმიმდევრულია.
// რიტმი: პირველი სცენა მესამე გაკვეთილის შემდეგ, შემდეგ ყოველი ოთხი გაკვეთილის მერე მონაცვლეობით
// სწრაფი რაუნდი (ბოლო მონაკვეთის თემებზე) და კლასის სცენა; სცენა ირჩევა იმ სფეროდან, რომლის
// გაკვეთილებიც ახლახან გაიარე (სუსტი სფეროები წინ). სცენების ამოწურვის შემდეგ — რაუნდი ყოველ ხუთ გაკვეთილზე.
export function stopsFor(p: Profile, st: AppState, path: PathItem[]): Stop[] {
  const areas = areasFor(p);
  const order = areas.map((a, i) => ({ a, r: p.self[a.id] ?? 2, i })).sort((x, y) => x.r - y.r || x.i - y.i).map(x => x.a.id);
  const left = SIMS.filter(s => s.dir === p.direction).sort((x, y) => order.indexOf(x.area) - order.indexOf(y.area));
  const out: Stop[] = []; let seg: string[] = [], segAreas: string[] = [], qn = 0, chn = 0, next: 'sim' | 'quick' = 'sim', gap = 0;
  path.forEach(it => {
    out.push({ kind: 'lesson', it, done: !!st.done[it.id] }); seg.push(it.id); segAreas.push(it.area.id); gap++;
    const lm = st.miss?.[it.id];
    if (lm?.length) out.push({ kind: 'fix', id: 'f-' + it.id, refs: lm, scope: 'lesson', title: it.l.title, done: !!st.fix?.['f-' + it.id] });
    const need = !qn && !chn ? 3 : left.length ? 4 : 5;
    if (gap < need) return;
    gap = 0;
    if (next === 'sim' && left.length) {
      const k = Math.max(0, left.findIndex(s => segAreas.includes(s.area)));
      const sim = left.splice(k, 1)[0], done = !!st.sims?.[sim.id];
      out.push({ kind: 'sim', done, ch: { n: chn + 1, title: CHAPTERS[chn] || `თავი ${chn + 1}`, sim, area: areas.find(a => a.id === sim.area) || areas[0], done } });
      chn++; segAreas = []; next = 'quick';
    } else {
      qn++; const id = 'q' + qn; out.push({ kind: 'quick', id, n: qn, ids: seg, done: !!st.pq?.[id] });
      // მონაკვეთის შეჯამება: ამ მონაკვეთის გაკვეთილებსა და რაუნდში დაშვებული ყველა შეცდომა
      const refs = [...new Set([...seg.flatMap(l => st.miss?.[l] || []), ...(st.miss?.[id] || [])])];
      if (refs.length) out.push({ kind: 'fix', id: 'r-' + id, refs, scope: 'segment', title: `მონაკვეთი ${qn}`, done: !!st.fix?.['r-' + id] });
      seg = []; next = 'sim';
    }
  });
  return out;
}

// სკოლის შენობის სართულები: სფეროები და გავლილი გაკვეთილების წილი
export const floorsOf = (p: Profile, st: AppState) => areasFor(p).map(a => { const ids = [...a.a, ...a.b, ...a.c]; return { id: a.id, title: a.title, color: a.color, pct: ids.length ? ids.filter(i => st.done[i]).length / ids.length : 0 }; });
export const areaOfLesson = (p: Profile, id: string) => areasFor(p).find(a => [...a.a, ...a.b, ...a.c].includes(id))?.id;
