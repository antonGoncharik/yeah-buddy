-- Суперсеты: сцепка соседних упражнений в шаблоне и тренировочной сессии (A1 / A2).

alter table public.workout_template_exercises
  add column if not exists superset_group smallint check (
    superset_group is null or superset_group > 0
  );

alter table public.session_exercises
  add column if not exists superset_group smallint check (
    superset_group is null or superset_group > 0
  );
