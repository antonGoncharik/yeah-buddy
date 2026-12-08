import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LandingScreen } from "@/_pages/landing/index.server";
import { APP_DESCRIPTION, APP_TITLE } from "@/shared/lib/core";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: { absolute: APP_TITLE },
  description: APP_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: APP_TITLE,
    description: APP_DESCRIPTION,
    url: "/",
  },
};

export default function HomePage() {
  if (process.env.NODE_ENV !== "production") {
    redirect("/today");
  }

  return <LandingScreen />;
}
