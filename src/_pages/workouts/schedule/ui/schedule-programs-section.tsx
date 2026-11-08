"use client";

import type { ProgramPresetId } from "@/entities/workout";
import { SectionHeading } from "@/shared/ui/section-heading";
import { ProgramPresetCatalog } from "@/widgets/workout";

export function ScheduleProgramsSection({
  saving,
  onPick,
}: {
  saving: boolean;
  onPick: (presetId: ProgramPresetId) => void;
}) {
  return (
    <section className="animate-rise flex flex-col gap-2">
      <SectionHeading
        title="Готовые программы"
        hint="Заменит текущий список. После постановки дни и упражнения можно менять — очередь пойдёт по твоей версии. На карточке — сколько тренировок и как часто обычно ходят; это не пн/ср/пт. Твои дни отложатся."
      />
      <ProgramPresetCatalog disabled={saving} onPick={onPick} />
    </section>
  );
}
