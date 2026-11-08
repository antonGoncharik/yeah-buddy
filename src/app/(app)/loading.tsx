"use client";

import { usePathname } from "next/navigation";
import { SettingsRouteLoading } from "@/_pages/settings/settings";
import { TodayRouteLoading } from "@/_pages/today/today";
import { WeekRouteLoading } from "@/_pages/today/week";
import { WorkoutsRouteLoading } from "@/_pages/workouts/workouts-hub";

export default function AppLoading() {
  const path = usePathname();
  if (path === "/workouts") {
    return <WorkoutsRouteLoading />;
  }
  if (path === "/settings") {
    return <SettingsRouteLoading />;
  }
  if (path === "/today/week") {
    return <WeekRouteLoading />;
  }
  if (path === "/today" || path === "") {
    return <TodayRouteLoading />;
  }
  return null;
}
