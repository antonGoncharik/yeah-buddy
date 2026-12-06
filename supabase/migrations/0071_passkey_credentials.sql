-- Ключ устройства для того же пользователя. Не отдельный аккаунт.
-- Клиент в базу не ходит: сервер использует service role.

create table if not exists public.passkey_credentials (
  credential_id text primary key check (
    char_length(credential_id) between 16 and 512
  ),
  user_id uuid not null references public.users (id) on delete cascade,
  public_key text not null check (char_length(public_key) between 16 and 4096),
  counter bigint not null default 0 check (counter >= 0),
  transports text[] not null default '{}',
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index if not exists passkey_credentials_user_id_idx
  on public.passkey_credentials (user_id);

alter table public.passkey_credentials enable row level security;
