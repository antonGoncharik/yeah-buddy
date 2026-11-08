import { TodayScreen } from "@/_pages/today/today";
import {
  getGeminiDictateApiKey,
  getGeminiPlateApiKey,
  getGeminiTextApiKey,
} from "@/entities/ai";

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const params = await searchParams;
  const date = typeof params.date === "string" ? params.date : undefined;
  const readOnly = params.view === "history";
  const fromSettings = params.from === "settings";
  const aiCapture = Boolean(getGeminiPlateApiKey() || getGeminiDictateApiKey());
  const aiText = Boolean(getGeminiTextApiKey());

  return (
    <TodayScreen
      initialDate={date}
      readOnly={readOnly}
      fromSettings={fromSettings}
      aiCapture={aiCapture}
      aiText={aiText}
    />
  );
}
