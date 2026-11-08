export { downloadJsonFile } from "./model/account/download";

export { accountExportFilename } from "./model/account/export-shape";
export { ACCOUNT_USER_ID_TABLES } from "./model/account/tables";
export {
  effectiveTrainingDay,
  gymFeaturesEnabled,
  resolveDayTypeForUser,
} from "./model/settings/gym-mode";
export {
  isOnboardingCompleted,
  readSettingsPayload,
} from "./model/settings/map";

export type {
  MacroFieldKey,
  SettingsFormState,
} from "./model/settings-form-state";
export {
  kcalFromFields,
  parseMacro,
  readSettings,
  toFormState,
  toPayload,
  withRecountedProtein,
} from "./model/settings-form-state";

export type {
  UserActivityLevel,
  UserGoalPace,
  UserSettings,
  UserSex,
  UserTrainingAge,
} from "./model/user-types";
