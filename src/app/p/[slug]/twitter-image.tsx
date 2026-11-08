import { notFound } from "next/navigation";
import { publicProgramIdFromSlug } from "@/entities/share";
import {
  PROGRAM_OG_CONTENT_TYPE,
  PROGRAM_OG_SIZE,
  programOgImage,
} from "@/entities/share/index.server";

export const alt = "Программа — Yeah Buddy";
export const size = PROGRAM_OG_SIZE;
export const contentType = PROGRAM_OG_CONTENT_TYPE;
export const runtime = "nodejs";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const id = publicProgramIdFromSlug(slug);
  if (!id) {
    notFound();
  }
  return programOgImage(id);
}
