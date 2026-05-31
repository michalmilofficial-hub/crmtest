-- =====================================================================
-- Apliko CRM — schemat bazy danych dla Supabase (PostgreSQL)
-- Wklej całość do: Supabase → SQL Editor → New Query → Run
-- =====================================================================

-- ---------- FIRMY ----------
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  industry text,
  city text,
  website text,
  phone text,
  size text,
  created_at timestamptz not null default now()
);

-- ---------- KONTAKTY ----------
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  position text,
  status text default 'lead',
  company_id uuid references public.companies(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- TRANSAKCJE ----------
create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  value numeric default 0,
  stage text not null default 'new',
  company_id uuid references public.companies(id) on delete set null,
  contact_id uuid references public.contacts(id) on delete set null,
  close_date date,
  created_at timestamptz not null default now()
);

-- ---------- ZADANIA ----------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  due date,
  done boolean not null default false,
  contact_id uuid references public.contacts(id) on delete set null,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- ROW LEVEL SECURITY — każdy użytkownik widzi wyłącznie swoje dane
-- =====================================================================
alter table public.companies enable row level security;
alter table public.contacts  enable row level security;
alter table public.deals     enable row level security;
alter table public.tasks     enable row level security;

-- Polityki dla COMPANIES
create policy "companies_select" on public.companies for select using (auth.uid() = user_id);
create policy "companies_insert" on public.companies for insert with check (auth.uid() = user_id);
create policy "companies_update" on public.companies for update using (auth.uid() = user_id);
create policy "companies_delete" on public.companies for delete using (auth.uid() = user_id);

-- Polityki dla CONTACTS
create policy "contacts_select" on public.contacts for select using (auth.uid() = user_id);
create policy "contacts_insert" on public.contacts for insert with check (auth.uid() = user_id);
create policy "contacts_update" on public.contacts for update using (auth.uid() = user_id);
create policy "contacts_delete" on public.contacts for delete using (auth.uid() = user_id);

-- Polityki dla DEALS
create policy "deals_select" on public.deals for select using (auth.uid() = user_id);
create policy "deals_insert" on public.deals for insert with check (auth.uid() = user_id);
create policy "deals_update" on public.deals for update using (auth.uid() = user_id);
create policy "deals_delete" on public.deals for delete using (auth.uid() = user_id);

-- Polityki dla TASKS
create policy "tasks_select" on public.tasks for select using (auth.uid() = user_id);
create policy "tasks_insert" on public.tasks for insert with check (auth.uid() = user_id);
create policy "tasks_update" on public.tasks for update using (auth.uid() = user_id);
create policy "tasks_delete" on public.tasks for delete using (auth.uid() = user_id);

-- ---------- INDEKSY (szybsze zapytania) ----------
create index if not exists idx_contacts_user on public.contacts(user_id);
create index if not exists idx_companies_user on public.companies(user_id);
create index if not exists idx_deals_user on public.deals(user_id);
create index if not exists idx_tasks_user on public.tasks(user_id);
