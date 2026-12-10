import { Suspense } from "react";

import { AssistantScreen } from "@/_pages/progress/assistant";

export default function ProgressAskPage() {
  return (
    <Suspense>
      <AssistantScreen />
    </Suspense>
  );
}
