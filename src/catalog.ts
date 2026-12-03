import catalogJson from './content/catalog.json';
import lessonsJson from './content/lessons.json';
import type { AppState, Catalog, LessonContent, LessonRef, Level, Module, Profile } from './types';

export const CATALOG = catalogJson as unknown as Catalog;
export const LESSONS = lessonsJson as unknown as Record<string, LessonContent>;

export const LEVEL_NAMES: Record<Level, string> = { primary: 'დაწყებითი (I–VI)', basic: 'საბაზო (VII–IX)', secondary: 'საშუალო (X–XII)' };
export const SUBJECTS_ON = CATALOG.subjects.length > 0;
export const hasContent = (id: string) => !!LESSONS[id];
export const subjectById = (id: string | null) => CATALOG.subjects.find(s => s.id === id) || null;
export const roleById = (id: string) => CATALOG.roles.find(r => r.id === id) || null;

export interface Track { id: string; label: string; title: string; intro?: string; modules: Module[] }

// ბილიკები, რომლებიც მომხმარებლის პროფილის მიხედვით ჩანს
export function tracksFor(p: Profile, subjectId: string | null): Track[] {
  if (p.direction === 'abit') return CATALOG.abit.tracks.map(t => ({ id: t.id, label: t.label, title: t.title, modules: t.modules }));
  if (p.direction === 'special') return CATALOG.special.tracks.map(t => ({ id: t.id, label: t.label, title: t.title, modules: t.modules }));
  const t: Track[] = [{ id: 'core', label: 'ბირთვი', title: CATALOG.core.title, modules: CATALOG.core.modules }];
  const s = subjectById(subjectId);
  if (s) {
    if (p.mode !== 'know') t.push({ id: 'did', label: 'დიდაქტიკა', title: s.name + ': საგნის დიდაქტიკა', modules: s.did });
    if (p.mode !== 'did') {
      const mods = s.know.filter(m => !m.levels || m.levels.some(l => p.levels.includes(l)));
      t.push({ id: 'know', label: 'საგნობრივი ცოდნა', title: s.name + ': საგნობრივი ცოდნა', modules: mods.length ? mods : s.know });
    }
  }
  if (p.role === 'primary' || p.role === 'mentor') { const r = roleById(p.role); if (r) t.push({ id: 'role', label: 'როლი', title: r.title, intro: r.intro, modules: r.modules }); }
  return t;
}

// გაკვეთილი ღიაა, თუ მოდულში მის წინ არსებული ყველა მზა გაკვეთილი დასრულებულია
export function isOpen(m: Module, l: LessonRef, st: AppState): boolean {
  if (!hasContent(l.id)) return false;
  if (st.profile?.unlockAll) return true;
  for (const x of m.lessons) { if (x.id === l.id) return true; if (hasContent(x.id) && !st.done[x.id]) return false; }
  return true;
}

export function nextLesson(tracks: Track[], st: AppState): { m: Module; l: LessonRef; track: Track } | null {
  const order = tracks.map((_, i) => tracks[(i + st.played) % tracks.length]);
  for (const tr of order) for (const m of tr.modules) for (const l of m.lessons)
    if (hasContent(l.id) && !st.done[l.id] && isOpen(m, l, st)) return { m, l, track: tr };
  return null;
}

export function allModules(): Module[] {
  return [...CATALOG.core.modules, ...CATALOG.subjects.flatMap(s => [...s.did, ...s.know]), ...CATALOG.roles.flatMap(r => r.modules), ...CATALOG.special.tracks.flatMap(t => t.modules), ...CATALOG.abit.tracks.flatMap(t => t.modules)];
}
export const findModule = (id: string) => allModules().find(m => m.id === id) || null;
export function findLesson(id: string): { m: Module; l: LessonRef } | null {
  for (const m of allModules()) for (const l of m.lessons) if (l.id === id) return { m, l };
  return null;
}
export const readyCount = (mods: Module[]) => mods.reduce((a, m) => a + m.lessons.filter(l => hasContent(l.id)).length, 0);
export const totalCount = (mods: Module[]) => mods.reduce((a, m) => a + m.lessons.length, 0);
