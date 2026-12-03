-- მასწავლე: მონაცემთა ბაზის სქემა
-- გაუშვით ერთხელ: Supabase → SQL Editor → New query → ჩასვით ეს ტექსტი → Run

-- თითო მომხმარებელს ერთი ჩანაწერი: მთელი პროგრესი, პროფილი და ჟურნალი
create table if not exists public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;

-- ახალ პროექტებში ცხრილზე წვდომა შესულ მომხმარებლებს ცალკე უნდა მიეცეს
grant select, insert, update, delete on public.progress to authenticated;

-- მომხმარებელი ხედავს და ცვლის მხოლოდ საკუთარ ჩანაწერს
drop policy if exists "own progress: read" on public.progress;
create policy "own progress: read" on public.progress
  for select using (auth.uid() = user_id);

drop policy if exists "own progress: insert" on public.progress;
create policy "own progress: insert" on public.progress
  for insert with check (auth.uid() = user_id);

drop policy if exists "own progress: update" on public.progress;
create policy "own progress: update" on public.progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own progress: delete" on public.progress;
create policy "own progress: delete" on public.progress
  for delete using (auth.uid() = user_id);
