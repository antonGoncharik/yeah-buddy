import { Suspense } from "react";

import { WeekScreen } from "@/_pages/today/week";

export default function WeekPage() {
  return (
    <Suspense>
      <WeekScreen />
    </Suspense>
  );
}
