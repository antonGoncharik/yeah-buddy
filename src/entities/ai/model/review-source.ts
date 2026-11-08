import type { FoodShare, MealPlate } from "@/entities/day/@x/ai";
import type { DayHistoryRow } from "@/entities/nutrition/@x/ai";
import type { UserGoal, UserSex, UserTrainingAge } from "@/entities/user/@x/ai";
import type {
  CurrentMacroState,
  MuscleSnapshot,
  RecentWorkoutSession,
  StrengthProgress,
} from "@/entities/workout/@x/ai";
import type { ReviewRange } from "./range";

export type ReviewSource = {
  range: ReviewRange;
  from: string;
  to: string;
  days: DayHistoryRow[];
  sessions: RecentWorkoutSession[];
  foods: FoodShare[];
  foodsRest?: FoodShare[];
  foodsTraining?: FoodShare[];
  mealsRest?: MealPlate[];
  mealsTraining?: MealPlate[];
  macro: CurrentMacroState;
  progress: StrengthProgress;
  seedWeight?: number | null;
  seedWaist?: number | null;
  sex?: UserSex | null;
  goal?: UserGoal | null;
  trainingAge?: UserTrainingAge | null;
  muscles?: MuscleSnapshot | null;
};
