import { AppHeader } from "@/shared/ui/app-header";
import { IconBone, TextBone } from "@/shared/ui/skeleton";

const WEEK_ROWS = [
  "пн, 7 октября",
  "вт, 8 октября",
  "ср, 9 октября",
  "чт, 10 октября",
  "пт, 11 октября",
  "сб, 12 октября",
  "вс, 13 октября",
] as const;

export function WeekLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Загрузка недели"
      aria-busy="true"
      className="flex flex-col gap-3"
    >
      <div className="card-surface flex flex-col gap-3.5 px-4 py-4">
        <div className="flex items-baseline justify-between gap-3 px-0.5">
          <TextBone text="Ритм 7 дней" className="text-xs font-semibold" />
          <TextBone text="еда 5/7 · зал 3" className="text-xs" />
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEK_ROWS.map((day) => (
            <div key={day} className="flex flex-col items-center gap-1">
              <span className="h-2" />
              <span className="h-15 w-full rounded-xl bg-muted/65" />
              <TextBone text="пн" className="text-[10px]" />
              <TextBone text="10" className="text-[11px]" />
            </div>
          ))}
        </div>
      </div>

      <ul className="card-surface divide-y divide-border/60 px-5 py-1.5">
        {WEEK_ROWS.map((day) => (
          <li key={day} className="flex items-center gap-3 py-3">
            <IconBone className="size-9 rounded-xl" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-baseline justify-between gap-3">
                <TextBone text={day} className="text-base font-semibold" />
                <TextBone text="Отдых" className="text-xs" />
              </span>
              <TextBone text="белок закрыт · зал" className="text-xs" />
            </span>
            <IconBone className="size-4.5" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function WeekRouteLoading() {
  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Неделя" />
      <div className="flex flex-col gap-3 px-4 pb-4">
        <WeekLoadingSkeleton />
      </div>
    </div>
  );
}
