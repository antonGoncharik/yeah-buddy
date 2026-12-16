/** Spoken name of the folded capture control. Order matches the icons. */
export function mealCaptureFoldLabel(input: {
  plate: boolean;
  voice: boolean;
  barcode: boolean;
  label: boolean;
  text: boolean;
}): string {
  const parts: string[] = [];
  if (input.plate) {
    parts.push("фото");
  }
  if (input.voice) {
    parts.push("голос");
  }
  if (input.barcode) {
    parts.push("штрихкод");
  }
  if (input.label) {
    parts.push("этикетка");
  }
  if (input.text) {
    parts.push("текст");
  }
  return joinOr(parts);
}

function joinOr(parts: string[]): string {
  if (parts.length === 0) {
    return "Запись";
  }
  const titled = parts.map((part, index) =>
    index === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part,
  );
  if (titled.length === 1) {
    return titled[0] ?? "Запись";
  }
  const last = titled[titled.length - 1];
  return `${titled.slice(0, -1).join(", ")} или ${last}`;
}
