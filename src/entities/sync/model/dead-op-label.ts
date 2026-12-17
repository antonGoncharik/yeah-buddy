/** A phone-side failure, never the request path. */
export function labelForDeadOp(row: { url: string }): string {
  const url = row.url;
  if (url.includes("/meal")) {
    return "Запись еды";
  }
  if (url.includes("/sessions")) {
    return "Тренировка";
  }
  if (url.startsWith("/api/days")) {
    return "День";
  }
  if (url.includes("/foods")) {
    return "Продукт";
  }
  if (url.includes("/settings") || url.includes("/account")) {
    return "Настройки";
  }
  return "Запись на телефоне";
}
