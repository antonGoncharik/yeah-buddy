import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";

export function formatWorkDate(isoDate: string): string {
  try {
    return format(parseISO(isoDate), "d MMM", { locale: ru });
  } catch {
    return isoDate;
  }
}
