// ანგარიშები და პროგრესის სინქრონიზაცია Supabase-ით.
// შესვლა ელფოსტაზე გაგზავნილი ბმულით (პაროლის გარეშე). პროგრესი ინახება public.progress ცხრილში.
import type { SupabaseClient, Session } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, accountsEnabled } from './config';
import type { AppState } from './types';

export type AccountStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'error';
export interface AccountInfo { status: AccountStatus; email: string | null; detail?: string }

let client: SupabaseClient | null = null;
async function sb(): Promise<SupabaseClient | null> {
  if (!accountsEnabled()) return null;
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js');
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  }
  return client;
}

export class Account {
  private session: Session | null = null;
  private pending: AppState | null = null;
  private writing = false;
  private timer: number | undefined;
  private onInfo: (i: AccountInfo) => void;
  private onRemote: (s: AppState) => void;
  constructor(onInfo: (i: AccountInfo) => void, onRemote: (s: AppState) => void) { this.onInfo = onInfo; this.onRemote = onRemote; }

  private info(status: AccountStatus, detail?: string) { this.onInfo({ status, email: this.session?.user.email ?? null, detail }); }
  private fail(e: unknown) {
    const x = e as { code?: string; message?: string };
    console.warn('სინქრონიზაციის შეცდომა', e);
    this.info('error', [x?.code, x?.message].filter(Boolean).join(': ') || String(e));
  }

  async init(getLocal: () => AppState) {
    const c = await sb();
    if (!c) { this.onInfo({ status: 'off', email: null }); return; }
    const { data } = await c.auth.getSession();
    await this.useSession(data.session, getLocal);
    c.auth.onAuthStateChange((_e, s) => { if ((s?.user.id ?? null) !== (this.session?.user.id ?? null)) this.useSession(s, getLocal); });
  }

  // შესვლისას: თუ სერვერზე უფრო ახალი პროგრესია — ვიღებთ მას, თუ არა — ვტვირთავთ ადგილობრივს
  private async useSession(s: Session | null, getLocal: () => AppState) {
    this.session = s;
    if (!s) { this.info('signed-out'); return; }
    this.info('syncing');
    try {
      const c = (await sb())!;
      const { data, error } = await c.from('progress').select('state').eq('user_id', s.user.id).maybeSingle();
      if (error) throw error;
      const remote = data?.state as AppState | undefined;
      const local = getLocal();
      if (remote && (remote.updatedAt ?? 0) > (local.updatedAt ?? 0)) this.onRemote(remote);
      else await this.write(local);
      this.info('synced');
    } catch (e) { this.fail(e); }
  }

  save(state: AppState) {
    if (!this.session) return;
    this.pending = state;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.flush(), 1500);
  }
  private async flush() {
    if (!this.session || this.writing || !this.pending) return;
    const s = this.pending; this.pending = null;
    await this.write(s);
    if (this.pending) this.flush();
  }
  private async write(state: AppState) {
    const c = await sb(); if (!c || !this.session) return;
    this.writing = true;
    try {
      const { error } = await c.from('progress').upsert({ user_id: this.session.user.id, state, updated_at: new Date().toISOString() });
      if (error) throw error;
      this.info('synced');
    } catch (e) { this.fail(e); }
    finally { this.writing = false; }
  }

  async signIn(email: string): Promise<string | null> {
    const c = await sb(); if (!c) return 'ანგარიშები ჯერ ჩართული არ არის';
    const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    return error ? error.message : null;
  }
  async signOut() { const c = await sb(); if (c) await c.auth.signOut(); this.session = null; this.info('signed-out'); }
}
