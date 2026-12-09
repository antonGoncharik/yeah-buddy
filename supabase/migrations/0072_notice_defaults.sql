-- Extra notices start off for new accounts. Rows that already stored a flag keep it.
-- Morning plan and the gym-gap nudge had no switch and always sent, so those rows stay on.

alter table public.user_settings
  alter column weekly_digest_enabled set default false,
  alter column monthly_report_enabled set default false,
  alter column pr_push_enabled set default false,
  alter column weigh_in_enabled set default false,
  alter column streak_reminder_enabled set default false;

alter table public.user_settings
  add column if not exists morning_session_enabled boolean,
  add column if not exists gym_nudge_enabled boolean;

update public.user_settings
set morning_session_enabled = true
where morning_session_enabled is null;

update public.user_settings
set gym_nudge_enabled = true
where gym_nudge_enabled is null;

alter table public.user_settings
  alter column morning_session_enabled set default false,
  alter column morning_session_enabled set not null,
  alter column gym_nudge_enabled set default false,
  alter column gym_nudge_enabled set not null;

comment on column public.user_settings.morning_session_enabled is
  '08:00 notice naming today''s planned session. Existing rows stay on; new accounts default off.';

comment on column public.user_settings.gym_nudge_enabled is
  '18:00 nudge after a 6–8 day gym gap. Existing rows stay on; new accounts default off.';
