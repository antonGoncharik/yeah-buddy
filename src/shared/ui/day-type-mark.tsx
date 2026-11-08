import { cn } from "@/shared/lib/core";
import { DumbbellDoodle, MealDayDoodle } from "@/shared/ui/doodles";

export function DayTypeMark({
  training,
  className,
}: {
  training: boolean;
  className?: string;
}) {
  if (training) {
    return <DumbbellDoodle className={cn("h-3.5 w-7", className)} />;
  }
  return <MealDayDoodle className={cn("size-4", className)} />;
}
