export type Level = 'primary' | 'basic' | 'secondary';
export type Role = 'subject' | 'primary' | 'mentor';
export type Direction = 'general' | 'special' | 'abit';
export type Mode = 'did' | 'know' | 'both';
export type Exp = 'e0' | 'e1' | 'e2' | 'e3';
export type Lvl = 'a' | 'b' | 'c';
export interface Area { id: string; title: string; desc: string; color: string; a: string[]; b: string[]; c: string[] }

export interface LessonRef { id: string; title: string }
export interface Module { id: string; title: string; lessons: LessonRef[]; levels?: Level[]; std?: string; concepts?: string }
export interface Subject { id: string; name: string; group: string; grades: string; news: string; levels: Level[]; did: Module[]; know: Module[]; misconceptions: string[] }
export interface RolePath { id: string; title: string; intro: string; modules: Module[] }
export interface Catalog { version: number; core: { id: string; title: string; modules: Module[] }; subjects: Subject[]; roles: RolePath[]; special: { tracks: { id: string; label: string; title: string; modules: Module[] }[] }; abit: { tracks: { id: string; label: string; title: string; modules: Module[] }[] }; paths: { general: Area[]; special: Area[]; abit: Area[] } }

export type Exercise =
  | { k: 'mc' | 'sc' | 'two' | 'gap'; q: string; o: string[]; a: number; e: string }
  | { k: 'tf'; q: string; a: boolean; e: string }
  | { k: 'ord'; q: string; items: string[]; e: string }
  | { k: 'mt'; q: string; pairs: [string, string][]; e: string }
  | { k: 'cls'; q: string; cats: string[]; items: [string, number][]; e: string }
  | { k: 'err'; q: string; ctx: string; lines: string[]; a: number; e: string }
  | { k: 'open'; q: string; model: string; check: string[]; e: string };

export interface LessonContent { draft?: boolean; goal?: string; std?: string; card?: string; ex: Exercise[]; ch?: string; src?: string }

export interface Profile { direction: Direction; role: Role; subjects: string[]; main: string | null; levels: Level[]; mode: Mode; goal: number; unlockAll: boolean; exp: Exp; self: Record<string, number> }
export interface JournalEntry { id: number; lesson: string; lt: string; ch: string; note: string; date: string; tried: boolean; ref: string }
export interface AppState {
  v: 1; updatedAt: number; profile: Profile | null;
  xp: number; streak: number; best: number; last: string;
  hearts: number; hDay: string; tXp: number; tDay: string;
  done: Record<string, { at: string; perfect: boolean }>;
  perfect: number; played: number; journal: JournalEntry[];
  sound?: boolean; q?: { day: string; p: Record<string, number>; got: boolean }; cb?: number; rb?: number; rn?: number; gifts?: number;
  sims?: Record<string, { at: string; score: number }>; story?: Record<string, number>; pq?: Record<string, number>; miss?: Record<string, string[]>; fix?: Record<string, number>; spent?: number; frz?: number;
}
