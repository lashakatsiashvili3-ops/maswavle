// შენახვის ფენა. ნაგულისხმევად მონაცემები ამ მოწყობილობაზე ინახება.
// თუ აპლიკაცია claude.ai-ზე გამოქვეყნებული გვერდიდან გაიხსნა და მომხმარებელს მონაცემთა ბაზა ეკუთვნის,
// პროგრესი ღრუბელშიც სინქრონიზდება. სხვა სერვერზე გადასვლისას (მაგალითად, Supabase) საკმარისია
// ამ ფაილში ახალი ადაპტერის დამატება.
import type { AppState } from './types';

const KEY = 'zrdis-biliki-app-v1';

declare global { interface Window { claude?: { use(name: string): Promise<any> } } }

export function loadLocal(): AppState | null {
  try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch { return null; }
}
export function saveLocal(s: AppState) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } }
export function clearLocal() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }

export type SyncStatus = 'local' | 'connecting' | 'cloud' | 'error';

interface CloudDoc { get(): Promise<{ exists: boolean; data(): any }>; set(d: Record<string, unknown>): Promise<void> }

export class CloudSync {
  private doc: CloudDoc | null = null;
  private pending: AppState | null = null;
  private writing = false;
  private timer: number | undefined;
  private onStatus: (s: SyncStatus) => void;
  constructor(onStatus: (s: SyncStatus) => void) { this.onStatus = onStatus; }

  // აბრუნებს ღრუბელში შენახულ მდგომარეობას, თუ ის არსებობს
  async connect(): Promise<AppState | null> {
    const use = window.claude?.use;
    if (!use) { this.onStatus('local'); return null; }
    this.onStatus('connecting');
    try {
      const timeout = new Promise<null>(r => setTimeout(() => r(null), 10000));
      const [db, user] = await Promise.race([Promise.all([use('db'), use('user')]), timeout.then(() => [null, null])]) as any[];
      if (!db || !user) { this.onStatus('local'); return null; }
      const id = await user.id();
      if (!id) { this.onStatus('local'); return null; }
      this.doc = db.doc('data/users/' + id + '/state') as CloudDoc;
      const snap = await this.doc.get();
      this.onStatus('cloud');
      return snap.exists ? (snap.data()?.state as AppState) ?? null : null;
    } catch { this.doc = null; this.onStatus('local'); return null; }
  }

  // ერთდროულად ერთი ჩაწერა; ცვლილებები 1,5 წამით გროვდება
  save(s: AppState) {
    if (!this.doc) return;
    this.pending = s;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.flush(), 1500);
  }
  private async flush() {
    if (!this.doc || this.writing || !this.pending) return;
    const s = this.pending; this.pending = null; this.writing = true;
    try { await this.doc.set({ state: JSON.parse(JSON.stringify(s)) }); this.onStatus('cloud'); }
    catch { this.onStatus('error'); this.doc = null; }
    finally { this.writing = false; if (this.pending) this.flush(); }
  }
}
