"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function GrantCatcher({
  children,
  peek,
  openPath,
}: {
  children: React.ReactNode;
  peek: () => string | null;
  openPath: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!peek()) {
      return;
    }
    if (pathname === openPath) {
      return;
    }
    router.replace(openPath);
  }, [openPath, pathname, peek, router]);

  return children;
}
