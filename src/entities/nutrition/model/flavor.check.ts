import type { PhaseCircleProgress } from "@/entities/workout/@x/nutrition";
import {
  BODYBUILDER_LINE,
  COMEBACK_WEEK_LINE,
  comebackLine,
  consecutiveProteinHits,
  DELOAD_EGG_LINE,
  EARLY_LINE,
  EVENING_LINE,
  FAVORITE_OFFER_HINT,
  favoriteOfferLine,
  firstDeloadLine,
  firstPhaseLine,
  foodSearchEasterEgg,
  foodSearchEmptyLine,
  GAIN_MODE_LINES,
  GYMLIFE_LINE,
  goalModeLine,
  hundredWeightLine,
  INVITE_QR_CAPTION,
  LATE_NIGHT_LINE,
  LEG_DAY_LINE,
  LIGHT_WEIGHT_BABY_LINE,
  LIGHT_WEIGHT_LINE,
  LOSE_MODE_LINES,
  liveProteinHits,
  loadingFlavor,
  loadingLine,
  macrosClosedLine,
  mealEmptyLine,
  mealProteinShareLine,
  nightLoadingLine,
  overflowKcalLabel,
  PEANUT_LINE,
  PLATE_225_LINE,
  PROTEIN_STREAK_LINE,
  packQrCaption,
  priorProteinHits,
  proteinAlmostLine,
  proteinClosed,
  proteinWeekLine,
  STEADY_WEIGHT_LINE,
  sessionDoneHeadline,
  sessionDoneLead,
  sessionMilestoneLine,
  sessionRaiseLine,
  splashBeatProgress,
  steadyWeightLine,
  trainingDayGapLine,
  WAIST_GAP_LINE,
  WEIGHT_GAP_LINE,
  waistGapLine,
  weightGapLine,
} from "./flavor";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const deload: PhaseCircleProgress = {
  phase_type: "deload",
  phase_name: "Сброс",
  next_phase_type: null,
  next_phase_name: null,
  last_in_cycle: true,
  increases_on_end: false,
  kg_increase_on_end: null,
  hold_weights: false,
  completed_count: 1,
  circle_size: 3,
  suggest_end: false,
  opened_itself: false,
};

assertEqual(loadingFlavor({ splash: true }), "boot", "splash is boot");
assertEqual(
  loadingFlavor({ title: "Читаю фото…" }),
  "food",
  "titled overlay is food",
);
assertEqual(loadingFlavor({}), "idle", "plain loader");
assertEqual(
  loadingLine("boot", 0),
  "Ищем мотивацию. Если не найдем, запустим так.",
  "boot hour 0 is the known line",
);
assertEqual(
  loadingLine("boot", 3_600_000),
  "Тут 20 строчек кода, а не 3 по 8. Погоди секунду.",
  "boot rotates hourly",
);
assertEqual(
  loadingLine("idle", 0),
  "Грузимся... Как твоя голова после дня ног.",
  "idle hour 0",
);

assertEqual(sessionDoneHeadline(null), "Готово", "no feel yet");
assertEqual(sessionDoneHeadline("easy"), "Yeah buddy.", "easy headline");
assertEqual(sessionDoneHeadline("close"), "Впритык.", "close headline");
assertEqual(sessionDoneHeadline("miss"), "Не пошло.", "miss headline");
assertEqual(sessionDoneLead(null), null, "no lead until feel");
assertEqual(sessionDoneLead("easy"), null, "easy lead stays in the headline");
assertEqual(sessionDoneLead("close"), "Так и надо.", "close lead");
assertEqual(sessionDoneLead("miss"), "Бывает. Записано как было.", "miss lead");
assertEqual(
  sessionRaiseLine(true, "easy"),
  "Где-то взял больше плана. Максимум сам не вырастет.",
  "above plan wins",
);
assertEqual(
  sessionRaiseLine(false, "easy"),
  "Можно поднять максимум.",
  "easy raise without repeating Легко",
);
assertEqual(
  sessionRaiseLine(false, null),
  "Можно поднять максимум.",
  "raise before feel",
);

assertEqual(sessionMilestoneLine(9), null, "not yet ten");
assertEqual(
  sessionMilestoneLine(1),
  "Первый. Штанга заметила.",
  "first session",
);
assertEqual(
  sessionMilestoneLine(10),
  "Десять. Уже не разовый заход.",
  "tenth session",
);
assertEqual(sessionMilestoneLine(25), "Двадцать пять. Уже привычка.", "25th");
assertEqual(
  sessionMilestoneLine(50),
  "Пятьдесят. Уже не случайность.",
  "fiftieth",
);
assertEqual(
  sessionMilestoneLine(100),
  "Сотня. Можно не считать, но мы посчитали.",
  "hundredth",
);
assertEqual(sessionMilestoneLine(51), null, "after fifty is silent");

assertEqual(firstDeloadLine(null), null, "no cycle");
assertEqual(
  firstDeloadLine(deload),
  "Сброс. Легче — не значит зря.",
  "first deload session",
);
assertEqual(
  firstDeloadLine({ ...deload, completed_count: 0 }),
  "Сброс. Легче — не значит зря.",
  "just entered deload",
);
assertEqual(
  firstDeloadLine({ ...deload, completed_count: 2 }),
  null,
  "later deload is quiet",
);
assertEqual(
  firstDeloadLine({ ...deload, phase_type: "peak" }),
  null,
  "peak is not deload",
);
assertEqual(
  firstPhaseLine({ ...deload, phase_type: "peak", phase_name: "Рывок" }),
  "Рывок. Не плюсуй сгоряча.",
  "first peak",
);
assertEqual(
  firstPhaseLine({ ...deload, phase_type: "volume", phase_name: "Набор" }),
  "Набор. Тот же максимум, больше работы.",
  "first volume",
);
assertEqual(
  firstPhaseLine({
    ...deload,
    phase_type: "volume",
    phase_name: "Тест",
    increases_on_end: true,
  }),
  "Тест. Здесь решается максимум.",
  "first test week",
);
assertEqual(
  firstPhaseLine({ ...deload, phase_type: "ramp", phase_name: "Разгон" }),
  "Разгон. Не гони вес.",
  "first ramp",
);
assertEqual(
  comebackLine("2026-10-01", "2026-09-01"),
  "Месяц без зала. Нормально, что вернулся.",
  "a month away",
);
assertEqual(
  comebackLine("2026-09-15", "2026-09-01"),
  "Давно не были. Нормально.",
  "two weeks away",
);
assertEqual(
  comebackLine("2026-09-08", "2026-09-01"),
  COMEBACK_WEEK_LINE,
  "one week away",
);
assertEqual(
  comebackLine("2026-09-07", "2026-09-01"),
  null,
  "six days is early",
);
assertEqual(
  comebackLine("2026-09-14", "2026-09-01"),
  COMEBACK_WEEK_LINE,
  "thirteen still before two weeks",
);
assertEqual(comebackLine("2026-09-15", null), null, "first has no comeback");

assertEqual(
  consecutiveProteinHits([
    { day: { fact_protein: 160, target_protein: 160 } },
    { day: { fact_protein: 161, target_protein: 160 } },
    { day: { fact_protein: 159.6, target_protein: 160 } },
    { day: { fact_protein: 180, target_protein: 160 } },
    { day: { fact_protein: 160, target_protein: 160 } },
    { day: { fact_protein: 200, target_protein: 160 } },
    { day: { fact_protein: 160, target_protein: 160 } },
  ]),
  7,
  "seven days closed",
);
assertEqual(
  consecutiveProteinHits([
    { day: { fact_protein: 100, target_protein: 160 } },
    { day: { fact_protein: 180, target_protein: 160 } },
  ]),
  0,
  "today miss breaks the streak",
);
assertEqual(
  consecutiveProteinHits([
    { day: null },
    { day: { fact_protein: 180, target_protein: 160 } },
  ]),
  0,
  "empty today breaks",
);
assertEqual(proteinWeekLine(3), null, "three is not a streak");
assertEqual(proteinWeekLine(4), PROTEIN_STREAK_LINE, "four days on the day");
assertEqual(
  proteinWeekLine(6),
  PROTEIN_STREAK_LINE,
  "six still the four-day line",
);
assertEqual(
  proteinWeekLine(7),
  "Белок семь дней подряд. Стабильно.",
  "week closed",
);
assertEqual(
  priorProteinHits(
    [
      { date: "2026-09-19", fact_protein: 160, target_protein: 160 },
      { date: "2026-09-18", fact_protein: 160, target_protein: 160 },
      { date: "2026-09-17", fact_protein: 160, target_protein: 160 },
      { date: "2026-09-16", fact_protein: 160, target_protein: 160 },
    ],
    "2026-09-19",
  ),
  3,
  "prior skips today",
);
assertEqual(liveProteinHits(true, 3), 4, "today closed adds the fourth");
assertEqual(liveProteinHits(false, 3), 0, "open today breaks");
assertEqual(
  proteinWeekLine(14),
  "Белок две недели подряд. Это уже характер.",
  "two weeks closed",
);

assertEqual(proteinClosed(0.4, 160), true, "protein hit");
assertEqual(proteinClosed(0.6, 160), true, "inside five percent");
assertEqual(proteinClosed(8, 152), true, "eight grams under 160 is -5% floor");
assertEqual(proteinClosed(9, 151), false, "past five percent");
assertEqual(proteinClosed(0, 0), false, "empty day is not closed");
assertEqual(proteinClosed(-12, 180), true, "overflow is closed");
assertEqual(proteinAlmostLine(8, 152), null, "in-band is not almost");
assertEqual(overflowKcalLabel(true), "Ну, праздник.", "kcal overflow");
assertEqual(overflowKcalLabel(false), "Осталось", "kcal leftover");

const steadyDates = Array.from({ length: 14 }, (_, index) => {
  const day = String(index + 1).padStart(2, "0");
  return [`2026-09-${day}`, 81] as const;
});
assertEqual(
  steadyWeightLine(new Map(steadyDates), "2026-09-14"),
  STEADY_WEIGHT_LINE,
  "fourteen same days",
);
assertEqual(
  steadyWeightLine(new Map(steadyDates.slice(1)), "2026-09-14"),
  null,
  "thirteen is not enough",
);
assertEqual(
  steadyWeightLine(
    new Map([
      ...steadyDates.slice(0, 7),
      ["2026-09-08", 81.2],
      ...steadyDates.slice(8),
    ]),
    "2026-09-14",
  ),
  null,
  "jump breaks the stand",
);
assertEqual(
  steadyWeightLine(
    new Map([
      ...steadyDates.slice(0, 7),
      ["2026-09-08", 81.04],
      ...steadyDates.slice(8),
    ]),
    "2026-09-14",
  ),
  STEADY_WEIGHT_LINE,
  "0.04 kg still counts",
);

assertEqual(proteinAlmostLine(9, 111), "Почти.", "just below -5% floor");
assertEqual(proteinAlmostLine(0.4, 160), null, "closed is not almost");
assertEqual(
  proteinAlmostLine(15, 105),
  null,
  "more than 10% left is still work",
);
assertEqual(
  macrosClosedLine(
    { protein: 160, fat: 70, carbs: 200 },
    { target_protein: 160, target_fat: 70, target_carbs: 200 },
  ),
  "Три из трёх.",
  "all bars closed",
);
assertEqual(
  macrosClosedLine(
    { protein: 185, fat: 78, carbs: 175 },
    { target_protein: 160, target_fat: 70, target_carbs: 200 },
  ),
  "Три из трёх.",
  "surplus protein and ±15% fat/carbs still close all bars",
);
assertEqual(
  macrosClosedLine(
    { protein: 160, fat: 10, carbs: 200 },
    { target_protein: 160, target_fat: 70, target_carbs: 200 },
  ),
  null,
  "fat still open",
);
assertEqual(hundredWeightLine(100), "Сотня. Круглая.", "even hundred");
assertEqual(hundredWeightLine(100.04), "Сотня. Круглая.", "scale jitter");
assertEqual(hundredWeightLine(99.8), null, "not yet a hundred");
assertEqual(foodSearchEasterEgg("Ронни"), "Yeah buddy.", "ronnie search");
assertEqual(foodSearchEasterEgg("yeah buddy."), "Yeah buddy.", "full yeah");
assertEqual(
  foodSearchEasterEgg("Yeah buddy!"),
  "Yeah buddy.",
  "yeah with bang",
);
assertEqual(foodSearchEasterEgg("ronnie"), "Yeah buddy.", "latin ronnie");
assertEqual(foodSearchEasterEgg("coleman"), "Yeah buddy.", "coleman");
assertEqual(foodSearchEasterEgg("king ronnie"), "Yeah buddy.", "king");
assertEqual(
  foodSearchEasterEgg("light weight"),
  LIGHT_WEIGHT_LINE,
  "light weight search",
);
assertEqual(
  foodSearchEasterEgg("лёгкий вес"),
  LIGHT_WEIGHT_LINE,
  "ё maps to е",
);
assertEqual(
  foodSearchEasterEgg("light weight baby"),
  LIGHT_WEIGHT_BABY_LINE,
  "baby",
);
assertEqual(
  foodSearchEasterEgg("ain't nothin' but a peanut"),
  PEANUT_LINE,
  "peanut quote",
);
assertEqual(
  foodSearchEasterEgg("everybody wanna be a bodybuilder"),
  BODYBUILDER_LINE,
  "bodybuilder rant",
);
assertEqual(foodSearchEasterEgg("овсянка"), null, "real food");
assertEqual(foodSearchEasterEgg("leg day"), LEG_DAY_LINE, "leg day");
assertEqual(foodSearchEasterEgg("225"), PLATE_225_LINE, "bench plate");
assertEqual(foodSearchEasterEgg("deload"), DELOAD_EGG_LINE, "deload egg");
assertEqual(
  foodSearchEasterEgg("сушка"),
  "Сушка — белок остаётся. Углеводы по плану.",
  "cut slang",
);
assertEqual(foodSearchEasterEgg("качалка"), GYMLIFE_LINE, "gym life");
assertEqual(
  foodSearchEmptyLine("", "all"),
  "Продуктов ещё нет.",
  "all empty stays useful",
);
assertEqual(
  foodSearchEmptyLine("", "favorites"),
  "Нет избранных. Пока все равны.",
  "favorites empty",
);
assertEqual(
  foodSearchEmptyLine("", "recent"),
  "Недавних нет. Съешь что-нибудь.",
  "recent empty",
);
assertEqual(
  foodSearchEmptyLine("творог", "all"),
  "Нет такого. Или ещё не заводил.",
  "missed search",
);
assertEqual(
  foodSearchEmptyLine("творог", "all", true),
  "Нет в списке — запиши порцию сверху.",
  "lump miss",
);
assertEqual(
  foodSearchEmptyLine("yeah buddy", "all"),
  "Yeah buddy.",
  "egg beats empty",
);
assertEqual(
  favoriteOfferLine("Творог"),
  "Творог уже не первый раз.",
  "favorite offer",
);
assertEqual(
  FAVORITE_OFFER_HINT,
  "В избранное — не искать каждый обед.",
  "favorite offer hint",
);
assertEqual(
  mealEmptyLine("breakfast"),
  "Пока пусто. Утро само не запишется.",
  "breakfast empty",
);
assertEqual(
  mealEmptyLine("post_workout"),
  "Пока пусто. После зала запиши сюда.",
  "post empty",
);
assertEqual(
  packQrCaption("meals"),
  "Наведи камеру — откроется еда на день.",
  "meals qr",
);
assertEqual(
  packQrCaption("workouts"),
  "Наведи камеру — откроется программа.",
  "workouts qr",
);
assertEqual(
  packQrCaption("meal"),
  "Наведи камеру — откроется приём.",
  "meal qr",
);
assertEqual(
  INVITE_QR_CAPTION.includes("Нажми Start"),
  true,
  "invite qr keeps the start cue",
);
assertEqual(
  INVITE_QR_CAPTION.toLowerCase().includes("кивн"),
  false,
  "invite qr says what to do",
);
assertEqual(
  INVITE_QR_CAPTION.toLowerCase().includes("yeah buddy"),
  false,
  "invite qr does not lean on the catchphrase",
);
assertEqual(
  nightLoadingLine(new Date(2026, 8, 18, 2).getTime()),
  LATE_NIGHT_LINE,
  "2am boot",
);
assertEqual(
  nightLoadingLine(new Date(2026, 8, 18, 7).getTime()),
  EARLY_LINE,
  "7am boot",
);
assertEqual(
  nightLoadingLine(new Date(2026, 8, 18, 22).getTime()),
  EVENING_LINE,
  "10pm boot",
);
assertEqual(
  nightLoadingLine(new Date(2026, 8, 18, 0).getTime()),
  null,
  "midnight keeps the usual line",
);
assertEqual(
  nightLoadingLine(new Date(2026, 8, 18, 14).getTime()),
  null,
  "afternoon is quiet",
);
assertEqual(splashBeatProgress(0, "mug"), 1, "first beat");
assertEqual(splashBeatProgress(1, "dumbbell"), 2, "second beat");
assertEqual(splashBeatProgress(1, "cookie"), 0, "wrong resets");
assertEqual(splashBeatProgress(1, "mug"), 1, "mug restarts");
assertEqual(splashBeatProgress(3, "barbell"), 4, "sequence done");
assertEqual(splashBeatProgress(4, "mug"), 4, "done stays done");

assertEqual(
  mealProteinShareLine(90, 140, 2),
  "90 из 140 г. Почти весь белок здесь.",
  "dinner holds the protein",
);
assertEqual(mealProteinShareLine(40, 140, 2), "40 из 140 г", "smaller meal");
assertEqual(mealProteinShareLine(90, 90, 1), null, "one meal is not a split");
assertEqual(mealProteinShareLine(20, 30, 2), null, "thin day stays quiet");

assertEqual(
  trainingDayGapLine({
    training: true,
    fact: { protein: 120, carbs: 200 },
    rest: { protein: 120, carbs: 200 },
    day: { protein: 140, carbs: 250 },
  }),
  "Как на отдыхе. Ещё 20 г белка и 50 г углеводов.",
  "rest plate on a gym day",
);
assertEqual(
  trainingDayGapLine({
    training: true,
    fact: { protein: 40, carbs: 80 },
    rest: { protein: 120, carbs: 200 },
    day: { protein: 140, carbs: 250 },
  }),
  null,
  "early day is not a rest plate",
);
assertEqual(
  trainingDayGapLine({
    training: false,
    fact: { protein: 120, carbs: 200 },
    rest: { protein: 120, carbs: 200 },
    day: { protein: 120, carbs: 200 },
  }),
  null,
  "rest day has no gym gap",
);

assertEqual(
  waistGapLine({
    waist: null,
    lastWaistDate: "2026-08-01",
    accountAgeDays: 40,
    date: "2026-09-24",
    canLog: true,
  }),
  WAIST_GAP_LINE,
  "weeks without a waist",
);
assertEqual(
  waistGapLine({
    waist: null,
    lastWaistDate: "2026-09-20",
    accountAgeDays: 40,
    date: "2026-09-24",
    canLog: true,
  }),
  null,
  "recent waist stays quiet",
);
assertEqual(
  waistGapLine({
    waist: null,
    lastWaistDate: null,
    accountAgeDays: 21,
    date: "2026-09-24",
    canLog: true,
  }),
  WAIST_GAP_LINE,
  "never measured after three weeks",
);
assertEqual(
  waistGapLine({
    waist: null,
    lastWaistDate: null,
    accountAgeDays: 3,
    date: "2026-09-24",
    canLog: true,
  }),
  null,
  "new diary does not nag",
);
assertEqual(
  waistGapLine({
    waist: 84,
    lastWaistDate: "2026-08-01",
    accountAgeDays: 40,
    date: "2026-09-24",
    canLog: true,
  }),
  null,
  "today's waist closes the gap",
);
assertEqual(
  weightGapLine({
    weight: null,
    lastWeightDate: "2026-09-01",
    accountAgeDays: 40,
    date: "2026-09-24",
    canLog: true,
  }),
  WEIGHT_GAP_LINE,
  "two weeks without a weigh-in",
);
assertEqual(
  weightGapLine({
    weight: null,
    lastWeightDate: "2026-09-18",
    accountAgeDays: 40,
    date: "2026-09-24",
    canLog: true,
  }),
  null,
  "last week's weight stays quiet",
);
assertEqual(
  weightGapLine({
    weight: null,
    lastWeightDate: null,
    accountAgeDays: 14,
    date: "2026-09-24",
    canLog: true,
  }),
  WEIGHT_GAP_LINE,
  "never weighed after two weeks",
);
assertEqual(
  weightGapLine({
    weight: 83,
    lastWeightDate: "2026-09-01",
    accountAgeDays: 40,
    date: "2026-09-24",
    canLog: true,
  }),
  null,
  "today's weight closes the gap",
);

assertEqual(goalModeLine("keep", "2026-09-29"), null, "balance stays quiet");
assertEqual(goalModeLine(null, "2026-09-29"), null, "no goal stays quiet");

function listed(line: string, lines: readonly string[]): boolean {
  return lines.includes(line);
}

const loseLines = new Set<string>();
const gainLines = new Set<string>();
for (let day = 1; day <= 28; day += 1) {
  const date = `2026-09-${String(day).padStart(2, "0")}`;
  const lose = goalModeLine("lose", date);
  const gain = goalModeLine("gain", date);
  assertEqual(goalModeLine("lose", date), lose, "cut line stays for the date");
  assertEqual(goalModeLine("gain", date), gain, "bulk line stays for the date");
  if (lose != null) {
    loseLines.add(lose);
    assertEqual(
      listed(lose, LOSE_MODE_LINES),
      true,
      "cut line is from the cut list",
    );
  }
  if (gain != null) {
    gainLines.add(gain);
    assertEqual(
      listed(gain, GAIN_MODE_LINES),
      true,
      "bulk line is from the bulk list",
    );
  }
}
assertEqual(loseLines.size > 1, true, "cut rotates across the month");
assertEqual(gainLines.size > 1, true, "bulk rotates across the month");

console.log("flavor ok");
