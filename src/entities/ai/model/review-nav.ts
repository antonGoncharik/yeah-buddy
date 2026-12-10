export function reviewHref(from?: string | null): string {
  if (!from) {
    return "/progress";
  }
  return `/progress?from=${encodeURIComponent(from)}`;
}

export function assistantBackHref(from: string | null): string {
  switch (from) {
    case "today":
      return "/today";
    case "progress":
      return "/progress";
    default:
      return "/progress";
  }
}

export function reviewBackHref(from: string | null): string {
  switch (from) {
    case "food":
      return "/today/history";
    case "gym":
      return "/workouts/history";
    case "workouts":
      return "/workouts";
    case "today":
      return "/today";
    case "week":
      return "/today/week";
    case "settings":
      return "/settings";
    default:
      return "/today";
  }
}
