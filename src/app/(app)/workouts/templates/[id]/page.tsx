"use client";

import { useParams } from "next/navigation";
import { TemplateForm } from "@/_pages/workouts/template-form";
import { AppHeader } from "@/shared/ui/app-header";

export default function TemplatePage() {
  const params = useParams<{ id: string }>();
  const isNew = params.id === "new";

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title={isNew ? "Новая тренировка" : "Тренировка"}
        backHref="/workouts/schedule"
      />
      <div className="px-4 pb-4">
        <TemplateForm templateId={isNew ? undefined : params.id} />
      </div>
    </div>
  );
}
