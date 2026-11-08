import { CoachBoardScreen } from "@/_pages/coach/coach-board";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function CoachBoardPage({ params }: PageProps) {
  const { id } = await params;
  return <CoachBoardScreen grantId={id} />;
}
