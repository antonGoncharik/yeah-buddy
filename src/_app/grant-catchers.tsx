"use client";

import { peekPendingBuddyToken, peekPendingCoachToken } from "@/entities/share";
import { GrantCatcher } from "@/widgets/grant-link";

export function GrantCatchers({ children }: { children: React.ReactNode }) {
  return (
    <GrantCatcher peek={peekPendingCoachToken} openPath="/coach/open">
      <GrantCatcher peek={peekPendingBuddyToken} openPath="/buddy/open">
        {children}
      </GrantCatcher>
    </GrantCatcher>
  );
}
