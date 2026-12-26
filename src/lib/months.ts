import type { getFormatter } from "next-intl/server";
import { parseDate } from "@/lib/format";

type Formatter = Awaited<ReturnType<typeof getFormatter>>;

export type MonthGroup<T> = {
  /** YYYY-MM */
  month: string;
  events: T[];
};

/**
 * Groups events by the month they start in, keeping the list's order. A race that
 * runs over two months goes under the month it starts in.
 */
export function groupByMonth<T extends { start_date: string }>(events: T[]): MonthGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const event of events) {
    const month = event.start_date.slice(0, 7);
    const group = groups.get(month);
    if (group) group.push(event);
    else groups.set(month, [event]);
  }
  return [...groups].map(([month, events]) => ({ month, events }));
}

/** "Ianuarie 2027": Romanian month names are lowercase, but this starts a heading. */
export function formatMonth(format: Formatter, month: string): string {
  const text = format.dateTime(parseDate(`${month}-01`), { month: "long", year: "numeric" });
  return text.charAt(0).toUpperCase() + text.slice(1);
}
