"use client";

import { useMemo, useState } from "react";
import { calendarToday } from "@/entities/day";
import {
  BARBELL_DAILY_MODE_OPTIONS,
  BARBELL_DAILY_MODE_RULES,
  BARBELL_DAILY_MODE_SUBTITLE,
  type BarbellDailyChallenge,
  type BarbellDailyMode,
  balanceDeal,
  barbellDailyGrade,
  dailyChallenge,
  formatMissingRack,
  formatRack,
  plateLabel,
  readBarbellDailyProgress,
  streakDayWord,
} from "@/entities/workout";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { Segmented } from "@/shared/ui/segmented";
import { BarbellBalanceGame } from "./barbell-balance-game";
import { BarbellDailyGame } from "./barbell-daily-game";
import { BarbellDailyResultSummary } from "./barbell-daily-result-summary";
import { BarbellDailyShare } from "./barbell-daily-share";
import { BarbellPendulumGame } from "./barbell-pendulum-game";

export function BarbellDailyScreen() {
  const dayKey = calendarToday();
  const challenge = useMemo(
    () => dailyChallenge(dayKey),
    [dayKey],
  ) as BarbellDailyChallenge | null;
  const pile = useMemo(
    () => (challenge ? balanceDeal(challenge.parPlates, challenge.dayKey) : []),
    [challenge],
  );
  const [mode, setMode] = useState<BarbellDailyMode>("rack");
  const [progress, setProgress] = useState(() =>
    readBarbellDailyProgress(dayKey),
  );
  const [round, setRound] = useState(0);
  const [win, setWin] = useState<{
    moves: number;
    streak: number;
    grade: ReturnType<typeof barbellDailyGrade>;
  } | null>(null);

  if (!challenge) {
    return (
      <div className="flex flex-col gap-4">
        <AppHeader title="Собери штангу" />
        <p className="px-4 text-base text-muted-foreground">
          Задача дня не собралась — загляни завтра.
        </p>
      </div>
    );
  }

  const showShare = win != null || progress.completed;
  const missing = formatMissingRack(challenge.rack);

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title="Собери штангу"
        subtitle={BARBELL_DAILY_MODE_SUBTITLE[mode]}
      />

      <div className="screen-pad-x flex flex-col gap-4 pb-4">
        <Segmented
          value={mode}
          options={BARBELL_DAILY_MODE_OPTIONS}
          onChange={setMode}
        />
        <p className="text-sm leading-snug text-muted-foreground">
          {BARBELL_DAILY_MODE_RULES[mode]}
        </p>

        <div className={mode === "rack" ? "flex flex-col gap-4" : "hidden"}>
          <section className="card-surface flex flex-col gap-3 px-4 py-4">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Цель
                </p>
                {progress.streak > 0 ? (
                  <span className="font-num rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    Серия {progress.streak} {streakDayWord(progress.streak)}
                  </span>
                ) : null}
              </div>
              <p className="font-num text-2xl font-bold">
                {plateLabel(challenge.targetKg)} кг
              </p>
            </div>
            <div className="surface-inset flex flex-col gap-1 px-3 py-2.5 text-xs text-muted-foreground">
              <p className="leading-snug">
                На стойке: {formatRack(challenge.rack)}
              </p>
              {missing ? <p>Нет {missing}</p> : null}
            </div>
            {progress.bestMoves != null && progress.completed && win == null ? (
              <p className="text-sm text-muted-foreground">
                Сегодня уже собрал за {progress.bestMoves} — можно лучше или
                поделиться.
              </p>
            ) : null}
            <BarbellDailyGame
              key={round}
              challenge={challenge}
              onWin={({ moves, streak, grade }) => {
                setWin({ moves, streak, grade });
                setProgress(readBarbellDailyProgress(dayKey));
              }}
            />
            {showShare ? (
              <BarbellDailyResultSummary
                moves={win?.moves ?? progress.bestMoves ?? challenge.parMoves}
                parMoves={challenge.parMoves}
                grade={
                  win?.grade ??
                  barbellDailyGrade(
                    progress.bestMoves ?? challenge.parMoves,
                    challenge.parMoves,
                  )
                }
                parPlates={challenge.parPlates}
              />
            ) : null}
            {progress.completed ? (
              <Button
                type="button"
                variant="outline"
                className="h-11 text-base"
                onClick={() => {
                  setWin(null);
                  setRound((value) => value + 1);
                }}
              >
                Ещё раз
              </Button>
            ) : null}
          </section>

          {showShare ? (
            <section className="card-surface flex flex-col gap-3 px-4 py-4">
              <p className="text-base font-semibold">Кинуть друзьям</p>
              <p className="text-sm leading-snug text-muted-foreground">
                В чат или сторис — с кнопкой в дневник. Пусть тоже соберут
                штангу.
              </p>
              <BarbellDailyShare
                facts={{
                  dayKey: challenge.dayKey,
                  targetKg: challenge.targetKg,
                  moves: win?.moves ?? progress.bestMoves ?? challenge.parMoves,
                  parMoves: challenge.parMoves,
                }}
              />
            </section>
          ) : null}
        </div>

        {mode === "balance" ? (
          <section className="card-surface flex flex-col gap-3 px-4 py-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-medium text-muted-foreground">Цель</p>
              <p className="font-num text-2xl font-bold">
                {plateLabel(challenge.targetKg)} кг
              </p>
            </div>
            <BarbellBalanceGame
              key={challenge.dayKey}
              targetKg={challenge.targetKg}
              pile={pile}
            />
          </section>
        ) : null}

        {mode === "pendulum" ? (
          <section className="card-surface flex flex-col gap-3 px-4 py-4">
            <BarbellPendulumGame />
          </section>
        ) : null}
      </div>
    </div>
  );
}
