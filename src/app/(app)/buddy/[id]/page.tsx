import { BuddyBoardScreen } from "@/_pages/buddy/buddy-board";

export default async function BuddyBoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BuddyBoardScreen grantId={id} />;
}
