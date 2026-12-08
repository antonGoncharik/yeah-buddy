import { formatMacro } from "@/entities/nutrition/@x/telegram";
import {
  composeEveningMessage,
  composeReminderMessage,
  reminderDayCard,
  weekRecapText,
} from "./reminder-recap";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(weekRecapText(["привет"]), null, "a stray line is not a recap");
assertEqual(
  weekRecapText(["Зал: 2 тренировки"]),
  "За 14 дней:\nЗал: 2 тренировки",
  "a gym line is a recap",
);
assertEqual(composeReminderMessage(null, null), null, "nothing to send");
assertEqual(
  composeReminderMessage("Запиши", "За 14 дней:\nЗал: 2"),
  "Запиши\n\nЗа 14 дней:\nЗал: 2",
  "nag then recap",
);

const empty = reminderDayCard({
  protein: 0,
  kcal: 0,
  targetProtein: 150,
  targetKcal: 2000,
  gym: "rest",
});
assertEqual(empty.includes("Отдых"), true, "an empty day is rest");
assertEqual(empty.includes("ещё"), false, "an empty day does not nag the gap");

const short = reminderDayCard({
  protein: 100,
  kcal: 1200,
  targetProtein: 150,
  targetKcal: 2000,
  gym: "none",
});
assertEqual(
  short.includes(formatMacro(100)),
  true,
  "the card shows the protein",
);
assertEqual(short.includes("ещё"), true, "a short day names the gap");
assertEqual(short.includes("Зала не было"), true, "no gym is said");

assertEqual(
  composeEveningMessage("Запиши", null, "Белок", "ещё 20 г"),
  "Запиши\n\nБелок\nещё 20 г",
  "the evening card keeps the gap line",
);

console.log("reminder recap ok");
