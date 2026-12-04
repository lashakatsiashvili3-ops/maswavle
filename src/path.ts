import { CATALOG, findModule, hasContent } from './catalog';
import { SIMS } from './content/sims';
import type { Sim } from './content/sims';
import type { AppState, Area, Direction, Exp, Lvl, Module, LessonRef, Profile } from './types';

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

export const areasFor = (p: Profile): Area[] => CATALOG.paths[p.direction] || CATALOG.paths.general;
export const expOf = (p: Profile) => EXPS.find(e => e.id === p.exp) || EXPS[1];
export const rated = (p: Profile) => areasFor(p).every(a => p.self[a.id] >= 1);


// მოდულების მკაცრი, მიზანზე ორიენტირებული თანმიმდევრობა: სამი ეტაპი, საფუძვლებიდან ექსპერტიზამდე.
// მოდული მთლიანად გაივლება, გაკვეთილები — მოდულის რიგით. გამოტოვდება მხოლოდ ის მოდული, რომლის
// ყველა გაკვეთილი მომხმარებლის საწყის დონეზე დაბალია (თვითშეფასებითა და გამოცდილებით).
export const SEQUENCE: Record<Direction, { title: string; goal: string; mods: string[] }[]> = {
  // აბიტურიენტის გზა: მოდულები შინაარსის მომზადებისთანავე ჩნდება გზაზე
  abit: [
    { title: 'სისტემა, მიზანი და გეგმა', goal: 'გაიგო გამოცდების სისტემა, აირჩიო მიზანი და შეადგინო საკუთარი მზადების გეგმა',
      mods: ['ab-1', 'ab-2', 'ab-3'] },
    { title: 'როგორ ვისწავლოთ', goal: 'გამოიყენო სწავლის ეფექტური ხერხები, მართო ყურადღება და ხარისხიანად დაწერო',
      mods: ['ab-4', 'ab-5', 'ab-6'] },
    { title: 'გამოცდისთვის მზადყოფნა', goal: 'სტრატეგიულად იმუშაო ტესტზე, მართო სტრესი და მზად იყო გამოცდის დღისთვის',
      mods: ['ab-7', 'ab-8', 'ab-9'] },
  ],
  general: [
    { title: 'საფუძვლები', goal: 'დაგეგმო, წარმართო და შეაფასო გაკვეთილი უსაფრთხო, ინკლუზიურ გარემოში',
      mods: ['core-1', 'core-2', 'core-6', 'core-3', 'core-5', 'core-8', 'core-4', 'core-7', 'core-21', 'core-10', 'core-11'] },
    { title: 'პრაქტიკის გაღრმავება', goal: 'გააძლიერო სწავლება ყველა მოსწავლისთვის და განავითარო საკუთარი პრაქტიკა',
      mods: ['core-9', 'core-20', 'core-24', 'core-23', 'core-25', 'core-12', 'core-22', 'core-26'] },
    { title: 'ექსპერტიზა და ლიდერობა', goal: 'გაუძღვე ცვლილებას სკოლის დონეზე და დაეხმარო კოლეგებს',
      mods: ['core-13', 'core-14', 'core-15', 'core-16', 'core-17', 'core-18', 'core-19'] },
  ],
  special: [
    { title: 'საფუძვლები', goal: 'შეაფასო საჭიროება, შეადგინო ინდივიდუალური გეგმა და დაგეგმო მხარდაჭერა',
      mods: ['sp-found-1', 'sp-found-2', 'sp-found-3', 'sp-found-4', 'sp-found-5', 'sp-found-6', 'sp-found-7', 'sp-found-8'] },
    { title: 'საჭიროებები და ინტერვენციები', goal: 'მოარგო სწავლება კონკრეტულ საჭიროებებს და მართო მრავალსაფეხურიანი მხარდაჭერა',
      mods: ['sp-needs-1', 'sp-needs-2', 'sp-needs-3', 'sp-needs-4', 'sp-needs-5', 'sp-needs-6', 'sp-needs-7', 'sp-needs-8', 'sp-found-9', 'sp-found-10', 'sp-needs-9', 'sp-found-11'] },
    { title: 'ექსპერტიზა და ლიდერობა', goal: 'გაუძღვე ინკლუზიურ პრაქტიკას სკოლაში და მოამზადო კოლეგები და ოჯახები',
      mods: ['sp-lead-1', 'sp-lead-2', 'sp-lead-3', 'sp-lead-4', 'sp-lead-5', 'sp-lead-6', 'sp-lead-7'] },
  ],
};
export interface PathItem { id: string; area: Area; lvl: Lvl; m: Module; l: LessonRef; stage: number; k: number; of: number }

export function buildPath(p: Profile): PathItem[] {
  const areas = areasFor(p);
  const where: Record<string, { area: Area; lvl: Lvl }> = {};
  areas.forEach(a => LV.forEach(lv => a[lv].forEach(id => { where[id] = { area: a, lvl: lv }; })));
  const start = (a: Area) => LV.indexOf(levelFor(p.exp, p.self[a.id] ?? 2));
  const out: PathItem[] = [];
  SEQUENCE[p.direction].forEach((st, si) => st.mods.forEach(mid => {
    const m = findModule(mid); if (!m) return;
    const ls = m.lessons.filter(l => where[l.id] && hasContent(l.id));
    if (!ls.length) return;
    if (ls.every(l => LV.indexOf(where[l.id].lvl) < start(where[l.id].area))) return;
    ls.forEach((l, k) => out.push({ id: l.id, ...where[l.id], m, l, stage: si, k: k + 1, of: ls.length }));
  }));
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

// შეცდომები: გაკვეთილის შეცდომები ამავე გაკვეთილის ბოლოს სწორდება; ყოველი რაუნდის შემდეგ —
// მონაკვეთის შეჯამება (გაკვეთილებისა და რაუნდის ყველა შეცდომა). გზა მკაცრად თანმიმდევრულია.
// რიტმი: პირველი სცენა მესამე გაკვეთილის შემდეგ, შემდეგ ყოველი ოთხი გაკვეთილის მერე მონაცვლეობით
// სწრაფი რაუნდი (ბოლო მონაკვეთის თემებზე) და კლასის სცენა; სცენა ირჩევა იმ სფეროდან, რომლის
// გაკვეთილებიც ახლახან გაიარე (სუსტი სფეროები წინ). სცენების ამოწურვის შემდეგ — რაუნდი ყოველ ხუთ გაკვეთილზე.
export function stopsFor(p: Profile, st: AppState, path: PathItem[]): Stop[] {
  const areas = areasFor(p);
  const order = areas.map((a, i) => ({ a, r: p.self[a.id] ?? 2, i })).sort((x, y) => x.r - y.r || x.i - y.i).map(x => x.a.id);
  const left = SIMS.filter(s => s.dir === p.direction).sort((x, y) => order.indexOf(x.area) - order.indexOf(y.area));
  const out: Stop[] = []; let seg: string[] = [], segAreas: string[] = [], qn = 0, chn = 0, next: 'sim' | 'quick' = 'sim', gap = 0;
  let seen0 = 0;
  path.forEach(it => {
    seen0++;
    out.push({ kind: 'lesson', it, done: !!st.done[it.id] }); seg.push(it.id); segAreas.push(it.area.id); gap++;
    // მოკლე გზაზე (მაგალითად, აბიტურიენტის) გაჩერებები უფრო ხშირია, რომ ყველა სცენა გზაზე დაეტიოს
    const short = path.length < 60, base = short ? 3 : 4;
    const need = !qn && !chn ? 3 : left.length ? base : 5;
    if (gap < need) return;
    gap = 0;
    const slotsLeft = Math.floor((path.length - seen0) / base);
    const pushSim = () => {
      const k = Math.max(0, left.findIndex(s => segAreas.includes(s.area)));
      const sim = left.splice(k, 1)[0], done = !!st.sims?.[sim.id];
      out.push({ kind: 'sim', done, ch: { n: chn + 1, title: CHAPTERS[chn] || `თავი ${chn + 1}`, sim, area: areas.find(a => a.id === sim.area) || areas[0], done } });
      chn++; segAreas = [];
    };
    const pushQuick = () => {
      qn++; const id = 'q' + qn; out.push({ kind: 'quick', id, n: qn, ids: seg, done: !!st.pq?.[id] });
      // მონაკვეთის შეჯამება: ამ მონაკვეთის გაკვეთილებსა და რაუნდში დაშვებული ყველა შეცდომა
      const refs = [...new Set([...seg.flatMap(l => st.miss?.[l] || []), ...(st.miss?.[id] || [])])];
      if (refs.length) out.push({ kind: 'fix', id: 'r-' + id, refs, scope: 'segment', title: `მონაკვეთი ${qn}`, done: !!st.fix?.['r-' + id] });
      seg = [];
    };
    if (next === 'sim' && left.length) { pushSim(); next = 'quick'; }
    else {
      pushQuick(); next = 'sim';
      // სცენები ბევრია დარჩენილ გზასთან შედარებით: რაუნდის შემდეგ სცენაც ემატება
      if (left.length && left.length >= slotsLeft) { pushSim(); next = 'quick'; }
    }
  });
  // დარჩენილი სცენები მოკლე გზის ბოლოს
  left.forEach(sim => { const done = !!st.sims?.[sim.id]; out.push({ kind: 'sim', done, ch: { n: chn + 1, title: CHAPTERS[chn] || `თავი ${chn + 1}`, sim, area: areas.find(a => a.id === sim.area) || areas[0], done } }); chn++; });
  return out;
}

// სკოლის შენობის სართულები: სფეროები და გავლილი გაკვეთილების წილი
export const floorsOf = (p: Profile, st: AppState) => areasFor(p).map(a => { const ids = [...a.a, ...a.b, ...a.c]; return { id: a.id, title: a.title, color: a.color, pct: ids.length ? ids.filter(i => st.done[i]).length / ids.length : 0 }; });
export const areaOfLesson = (p: Profile, id: string) => areasFor(p).find(a => [...a.a, ...a.b, ...a.c].includes(id))?.id;
