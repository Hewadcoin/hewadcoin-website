-- Store exact-file fingerprints for AFN deposit receipts.
-- A match is advisory only: it never blocks, rejects, or approves a deposit.
create table if not exists public.afn_deposit_proof_fingerprints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  amount_afn numeric(20,2) not null check (amount_afn > 0),
  proof_sha256 text not null check (proof_sha256 ~ '^[0-9a-f]{64}$'),
  file_size bigint not null check (file_size > 0 and file_size <= 5242880),
  created_at timestamptz not null default now()
);

create index if not exists afn_deposit_proof_fingerprints_hash_idx
  on public.afn_deposit_proof_fingerprints (proof_sha256, created_at desc);
create index if not exists afn_deposit_proof_fingerprints_user_idx
  on public.afn_deposit_proof_fingerprints (user_id, created_at desc);

alter table public.afn_deposit_proof_fingerprints enable row level security;

drop policy if exists "Members can read own AFN deposit proof fingerprints"
  on public.afn_deposit_proof_fingerprints;
create policy "Members can read own AFN deposit proof fingerprints"
  on public.afn_deposit_proof_fingerprints for select
  to authenticated using (auth.uid() = user_id);

drop policy if exists "Members can add own AFN deposit proof fingerprints"
  on public.afn_deposit_proof_fingerprints;
create policy "Members can add own AFN deposit proof fingerprints"
  on public.afn_deposit_proof_fingerprints for insert
  to authenticated with check (auth.uid() = user_id);

grant select, insert on public.afn_deposit_proof_fingerprints to authenticated;
grant all on public.afn_deposit_proof_fingerprints to service_role;
