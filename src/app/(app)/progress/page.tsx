import { Suspense } from "react";

import { ReviewScreen } from "@/_pages/progress/review";

export default function ProgressPage() {
  return (
    <Suspense>
      <ReviewScreen />
    </Suspense>
  );
}
