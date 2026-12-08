import { TemplateAddScreen } from "@/_pages/settings/template-add/index.server";

export default function Page({
  params,
}: {
  params: Promise<{ dayType: string; mealType: string }>;
}) {
  return <TemplateAddScreen params={params} />;
}
