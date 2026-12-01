export function pickNextTemplate<T extends { id: string }>(
  templates: readonly T[],
  skipTemplateIds: readonly string[],
  lastId: string | null,
): T | null {
  if (templates.length === 0) {
    return null;
  }

  const skipped = new Set(skipTemplateIds);
  let current = templateAfter(templates, lastId);

  for (let step = 0; step < templates.length; step += 1) {
    if (!current) {
      return templates[0] ?? null;
    }
    if (!skipped.has(current.id)) {
      return current;
    }
    current = templateAfter(templates, current.id);
  }

  return templates[0] ?? null;
}

export function templateAfter<T extends { id: string }>(
  templates: readonly T[],
  lastId: string | null,
): T | null {
  if (templates.length === 0) {
    return null;
  }

  if (!lastId) {
    return templates[0] ?? null;
  }

  const index = templates.findIndex((template) => template.id === lastId);
  if (index < 0) {
    return templates[0] ?? null;
  }

  return templates[(index + 1) % templates.length] ?? null;
}
