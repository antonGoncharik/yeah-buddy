import {
  isSettingsPanelDismissSwipe,
  readSettingsPanelHistory,
  SETTINGS_PANEL_HISTORY_KEY,
  settingsPanelMotion,
  writeSettingsPanelHistory,
} from "./settings-panel-history";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const merged = writeSettingsPanelHistory(
  { ybExitAnchor: true, __NA: true },
  "goals",
);
assertEqual(merged.ybExitAnchor, true, "keeps the tab exit anchor");
assertEqual(merged.__NA, true, "keeps router history fields");
assertEqual(
  readSettingsPanelHistory(merged),
  "goals",
  "round-trips the open panel",
);

assertEqual(
  readSettingsPanelHistory(writeSettingsPanelHistory(merged, null)),
  null,
  "closing drops the panel key",
);
assertEqual(
  writeSettingsPanelHistory(merged, null).ybExitAnchor,
  true,
  "closing keeps the exit anchor",
);

assertEqual(readSettingsPanelHistory(null), null, "null state");
assertEqual(
  readSettingsPanelHistory({ [SETTINGS_PANEL_HISTORY_KEY]: "" }),
  null,
  "empty panel id is ignored",
);

assertEqual(
  settingsPanelMotion(null, "people"),
  "enter",
  "opening a panel can move in",
);
assertEqual(
  settingsPanelMotion("people", null),
  "static",
  "back to settings does not move the title",
);
assertEqual(
  settingsPanelMotion("data", null),
  "static",
  "back from data stays put",
);
assertEqual(
  settingsPanelMotion("food", "gym"),
  "enter",
  "switching panels can move",
);
assertEqual(isSettingsPanelDismissSwipe(80, 0), true, "swipe right");
assertEqual(isSettingsPanelDismissSwipe(-80, 10), true, "swipe left");
assertEqual(isSettingsPanelDismissSwipe(40, 0), false, "short drag");
assertEqual(isSettingsPanelDismissSwipe(20, 80), false, "vertical scroll");
