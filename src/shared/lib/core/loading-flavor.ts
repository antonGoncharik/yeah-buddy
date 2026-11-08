export type LoadingFlavor = "boot" | "food" | "idle";

export const LOADING_LINES: Record<LoadingFlavor, readonly string[]> = {
  boot: [
    "Ищем мотивацию. Если не найдем, запустим так.",
    "Тут 20 строчек кода, а не 3 по 8. Погоди секунду.",
    "Подгружаем базу. Медленно, зато без стероидов.",
    "Входим в зону анаболизма. Обувь снимите.",
    "Ищем твою спортивную форму. В шкафу нет, проверяем на сервере.",
    "Стоим в планке на стороне сервера. Спина уже трясется.",
    "Сервер ушел пить водичку, потому что сегодня ты этого еще не делал.",
    "Думаешь, серверу легко? Он сегодня тоже без углеводов.",
  ],
  food: [
    "Стираем из памяти твой вчерашний читмил. Почти готово.",
    "Считаем калории в воздухе, которыми ты подышал мимо кондитерской.",
    "Ищем белок в твоем рационе. Пока нашли только надежду.",
    "Взвешиваем твою совесть. Погрешность 500 ккал.",
    "Ищем белок в сосисках, нужно время.",
    "Считаем жидкие калории. Пиво тоже посчитаем.",
    "Загрузка... Отнимаем калории, которые ты якобы сжег.",
  ],
  idle: [
    "Грузимся... Как твоя голова после дня ног.",
    "Подожди. Штангу бросать нельзя, и приложение закрывать тоже.",
    "Ещё секунду. Не пиши в поддержку, мы не легли, мы на массе.",
    "Почти готово. Как твоя решимость дойти до зала.",
    "Грузимся... с такой же скоростью, с какой ты делаешь последний повтор.",
    "Грузим. Если приложение вылетит, засчитаем это как кардио.",
    "Жди. Это идеальное время, чтобы постоять у кулера с умным видом.",
  ],
};

export const YEAH_BUDDY_LINE = "Yeah buddy.";
export const LATE_NIGHT_LINE = "Ещё не спишь.";
export const EARLY_LINE = "Рано. Белок не спит.";
export const EVENING_LINE = "Вечер. Ещё можно добрать.";
export const SPLASH_HOLD_MS = 480;
export const SPLASH_BEAT_ORDER = [
  "mug",
  "dumbbell",
  "cookie",
  "barbell",
] as const;
export type SplashBeat = (typeof SPLASH_BEAT_ORDER)[number];

export function loadingFlavor(options: {
  splash?: boolean;
  title?: string;
}): LoadingFlavor {
  if (options.splash) {
    return "boot";
  }
  if (options.title) {
    return "food";
  }
  return "idle";
}

export function loadingLine(flavor: LoadingFlavor, nowMs: number): string {
  const lines = LOADING_LINES[flavor];
  const hour = Math.floor(nowMs / (1000 * 60 * 60));
  return lines[hour % lines.length] ?? lines[0];
}

export function nightLoadingLine(nowMs: number): string | null {
  const hour = new Date(nowMs).getHours();
  if (hour >= 1 && hour < 5) {
    return LATE_NIGHT_LINE;
  }
  if (hour >= 5 && hour < 9) {
    return EARLY_LINE;
  }
  if (hour >= 21) {
    return EVENING_LINE;
  }
  return null;
}

export function splashBeatProgress(current: number, key: SplashBeat): number {
  if (current >= SPLASH_BEAT_ORDER.length) {
    return current;
  }
  if (SPLASH_BEAT_ORDER[current] === key) {
    return current + 1;
  }
  return key === SPLASH_BEAT_ORDER[0] ? 1 : 0;
}
