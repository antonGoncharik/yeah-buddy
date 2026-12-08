import type { Metadata } from "next";
import { PublicProgramsScreen } from "@/_pages/share/public-programs";
import {
  APP_NAME,
  APP_TITLE,
  PUBLIC_PROGRAMS_INDEX_LEAD,
  PUBLIC_PROGRAMS_INDEX_TITLE,
} from "@/shared/lib/core";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: { absolute: `${PUBLIC_PROGRAMS_INDEX_TITLE} — ${APP_NAME}` },
  description: PUBLIC_PROGRAMS_INDEX_LEAD,
  alternates: { canonical: "/p" },
  openGraph: {
    title: `${PUBLIC_PROGRAMS_INDEX_TITLE} — ${APP_TITLE}`,
    description: PUBLIC_PROGRAMS_INDEX_LEAD,
    url: "/p",
  },
};

export default function PublicProgramsIndexPage() {
  return <PublicProgramsScreen />;
}
