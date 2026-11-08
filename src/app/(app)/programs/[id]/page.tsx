import { notFound } from "next/navigation";

import { ProgramDetailScreen } from "@/_pages/share/program-detail";
import { isPublicProgramId } from "@/entities/share";

export default async function ProgramPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isPublicProgramId(id)) {
    notFound();
  }

  return <ProgramDetailScreen id={id} />;
}
