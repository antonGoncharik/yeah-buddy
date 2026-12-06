export function chartMean(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function chartSpan(
  values: number[],
): { first: number; last: number; delta: number } | null {
  const first = values[0];
  const last = values[values.length - 1];
  if (first == null || last == null) {
    return null;
  }

  return { first, last, delta: last - first };
}

export function countChartHits(
  facts: number[],
  targets: number[],
  mode: "atLeast" | "within",
  ratio = 0.1,
): { hit: number; total: number } | null {
  const count = Math.min(facts.length, targets.length);
  let hit = 0;
  let total = 0;

  for (let index = 0; index < count; index += 1) {
    const fact = facts[index];
    const target = targets[index];
    if (fact == null || target == null || target <= 0) {
      continue;
    }

    total += 1;
    if (mode === "atLeast") {
      if (fact >= target) {
        hit += 1;
      }
      continue;
    }

    if (Math.abs(fact - target) / target <= ratio) {
      hit += 1;
    }
  }

  return total === 0 ? null : { hit, total };
}

export function chartInsight(
  parts: Array<string | null | undefined>,
): string | null {
  const line = parts
    .filter((part): part is string => Boolean(part))
    .join(" · ");
  return line === "" ? null : line;
}

/**
 * Time-aware Exponential Moving Average (default 7-day span).
 * Consecutive daily weigh-ins use alpha = 2 / (spanDays + 1) = 0.25;
 * multi-day gaps scale alpha smoothly as 1 - (1 - alpha_1)^dt.
 */
export function chartEma(
  points: ReadonlyArray<{ date: string; value: number }>,
  spanDays = 7,
): number[] {
  if (points.length === 0) {
    return [];
  }
  const alpha1 = 2 / (Math.max(1, spanDays) + 1);
  const out: number[] = [];
  let prev = points[0]?.value ?? 0;
  let prevDay = isoDayIndex(points[0]?.date ?? "");
  out.push(prev);

  for (let index = 1; index < points.length; index += 1) {
    const point = points[index];
    if (!point) {
      continue;
    }
    const day = isoDayIndex(point.date);
    const dt = prevDay != null && day != null ? Math.max(1, day - prevDay) : 1;
    const alpha = 1 - (1 - alpha1) ** dt;
    const next = prev + alpha * (point.value - prev);
    out.push(next);
    prev = next;
    prevDay = day;
  }

  return out;
}

function isoDayIndex(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return null;
  }
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isFinite(ms) ? Math.floor(ms / 86_400_000) : null;
}
