const TEMP_PREFIX = "temp:";

export function tempId(kind: string): string {
  return `${TEMP_PREFIX}${kind}:${Math.random().toString(36).slice(2, 10)}`;
}

export function isTempId(id: string): boolean {
  return id.startsWith(TEMP_PREFIX);
}
