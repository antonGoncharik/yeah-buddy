-- Гибридный календарь тренировок: постоянный недельный ритм + точечные правки по датам.

alter table public.workout_settings
  add column if not exists training_weekdays smallint[] not null default '{}';

alter table public.workout_settings
  drop constraint if exists workout_settings_training_weekdays_check;

alter table public.workout_settings
  add constraint workout_settings_training_weekdays_check
  check (training_weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]);

create table if not exists public.workout_schedule_overrides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  scheduled_date date not null,
  state text not null check (state in ('training', 'rest')),
  template_id uuid references public.workout_templates(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, scheduled_date),
  check (state = 'training' or template_id is null)
);

create index if not exists workout_schedule_overrides_template_id_idx
  on public.workout_schedule_overrides (template_id)
  where template_id is not null;

drop trigger if exists workout_schedule_overrides_set_updated_at
  on public.workout_schedule_overrides;

create trigger workout_schedule_overrides_set_updated_at
before update on public.workout_schedule_overrides
for each row execute function public.set_updated_at();

alter table public.workout_schedule_overrides enable row level security;
