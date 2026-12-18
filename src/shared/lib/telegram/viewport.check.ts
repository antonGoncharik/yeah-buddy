import {
  chromeBottomShift,
  contentSafeBottom,
  contentSafeTop,
  extraBottomGap,
  isKeyboardOpen,
  keyboardAssumedDismissed,
  keyboardBackClearsLift,
  keyboardCoverMeasured,
  keyboardCoverPx,
  keyboardFocusCounts,
  keyboardOverlayInset,
  nextSawKeyboardCover,
  syncTelegramViewport,
} from "./viewport";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

assertEqual(chromeBottomShift(852, 852), 0, "fullscreen: no chrome shift");
assertEqual(
  chromeBottomShift(852, 640),
  212,
  "collapsed Mini App lifts chrome into the visible area",
);
assertEqual(
  chromeBottomShift(800, 0),
  0,
  "missing stable height does not shift",
);
assertEqual(extraBottomGap(852, 818), 34, "iPhone home indicator gap");
assertEqual(
  extraBottomGap(852, 852),
  0,
  "no leftover under the visual viewport",
);
assertEqual(
  extraBottomGap(852, 500),
  0,
  "keyboard-sized gaps are not a home indicator",
);
assertEqual(
  isKeyboardOpen(400, { stableHeight: 640 }),
  true,
  "Telegram keyboard is shorter than stable height",
);
assertEqual(
  isKeyboardOpen(640, { stableHeight: 640 }),
  false,
  "collapsed Mini App without keyboard is not open",
);
assertEqual(
  isKeyboardOpen(818, { stableHeight: 852 }),
  false,
  "home indicator is not a keyboard",
);
assertEqual(
  isKeyboardOpen(500, { baselineHeight: 800, focusedField: true }),
  true,
  "browser keyboard vs remembered visual height",
);
assertEqual(
  isKeyboardOpen(500, { baselineHeight: 800 }),
  false,
  "scroll shrink without a focused field is not a keyboard",
);
assertEqual(
  isKeyboardOpen(700, { stableHeight: 800 }),
  false,
  "Mini App scroll shrink is not a keyboard",
);
assertEqual(
  isKeyboardOpen(800, { baselineHeight: 800 }),
  false,
  "full visual height is not a keyboard",
);
assertEqual(
  isKeyboardOpen(480, {
    stableHeight: 500,
    baselineHeight: 800,
    focusedField: true,
  }),
  true,
  "stable height that follows the keyboard still counts while typing",
);
assertEqual(
  isKeyboardOpen(480, { stableHeight: 500, baselineHeight: 800 }),
  false,
  "stable height that follows a scroll is not a keyboard",
);
assertEqual(
  isKeyboardOpen(800, { stableHeight: 800, focusedField: true }),
  true,
  "focused field counts as keyboard before the viewport shrinks",
);
assertEqual(keyboardOverlayInset(852, 400), 452, "keyboard overlay lift");
assertEqual(
  keyboardCoverPx(852, 296, 852),
  296,
  "a measured keyboard cover stays",
);
assertEqual(
  keyboardCoverPx(852, 0, 852),
  358,
  "an unreported phone keyboard still covers the bottom",
);
assertEqual(
  keyboardCoverPx(450, 0, 852),
  0,
  "a layout that already shrank needs no extra cover",
);
assertEqual(
  keyboardCoverPx(1200, 0, 1200),
  0,
  "a wide window does not invent a keyboard cover",
);
assertEqual(
  keyboardOverlayInset(852, 818),
  0,
  "home indicator is not an overlay lift",
);
assertEqual(contentSafeBottom(0), 0, "empty content inset");
assertEqual(contentSafeBottom(34), 34, "home-sized content inset is kept");
assertEqual(contentSafeBottom(48), 48, "MainButton content inset is kept");
assertEqual(
  contentSafeBottom(320),
  0,
  "keyboard leftover is not a content inset",
);
assertEqual(contentSafeTop(0, false), 0, "non-fullscreen keeps zero top inset");
assertEqual(
  contentSafeTop(0, true),
  44,
  "fullscreen floors missing content top inset",
);
assertEqual(
  contentSafeTop(60, true),
  60,
  "fullscreen keeps larger reported inset",
);

const vars = new Map<string, string>();
const root = {
  style: {
    setProperty(name: string, value: string) {
      vars.set(name, value);
    },
    removeProperty(name: string) {
      vars.delete(name);
    },
  },
  dataset: {} as DOMStringMap,
} as HTMLElement;

syncTelegramViewport(
  {
    onEvent() {},
    offEvent() {},
    safeAreaInset: { top: 47, bottom: 34, left: 0, right: 0 },
    contentSafeAreaInset: { top: 60, bottom: 320, left: 0, right: 0 },
  },
  root,
  { layoutHeight: 852, visualBottom: 852, visualHeight: 852 },
);

assertEqual(
  vars.get("--tg-content-safe-area-inset-bottom"),
  "0px",
  "stuck keyboard inset is not written into the tab bar",
);
assertEqual(
  vars.get("--tg-content-safe-area-inset-top"),
  "60px",
  "top content inset stays",
);
assertEqual(
  vars.get("--tg-safe-area-inset-bottom"),
  "34px",
  "device home indicator stays",
);

syncTelegramViewport(
  {
    onEvent() {},
    offEvent() {},
    isFullscreen: true,
    contentSafeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 },
  },
  root,
  { layoutHeight: 852, visualBottom: 852, visualHeight: 852 },
);

assertEqual(root.dataset.tgFullscreen, "true", "fullscreen flag is exposed");
assertEqual(
  vars.get("--tg-content-safe-area-inset-top"),
  "44px",
  "fullscreen applies top inset floor",
);

syncTelegramViewport(
  {
    onEvent() {},
    offEvent() {},
    viewportStableHeight: 852,
  },
  root,
  {
    layoutHeight: 852,
    visualTop: 40,
    visualBottom: 556,
    visualHeight: 516,
  },
);

assertEqual(root.dataset.keyboard, "open", "keyboard opens on shrunk visual");
assertEqual(
  vars.get("--app-fixed-bottom"),
  "296px",
  "keyboard overlay inset lifts bottom",
);
assertEqual(
  vars.get("--app-visual-top"),
  "40px",
  "scrolled visual viewport exposes top offset",
);

assertEqual(
  keyboardFocusCounts(true, false, false),
  true,
  "focus lifts before the keyboard is measured",
);
assertEqual(
  keyboardFocusCounts(true, true, false),
  false,
  "back gesture drops the lift after the keyboard was measured",
);
assertEqual(
  keyboardFocusCounts(true, true, true),
  true,
  "a measured keyboard stays while the field is focused",
);
assertEqual(
  nextSawKeyboardCover(true, false, false),
  false,
  "a dismissed keyboard forgets the cover",
);
assertEqual(
  keyboardBackClearsLift(false),
  true,
  "back drops a keyboard that was never measured",
);
assertEqual(
  keyboardBackClearsLift(true),
  false,
  "a measured keyboard stays until it actually closes",
);
assertEqual(
  keyboardAssumedDismissed({
    fromResize: true,
    focused: true,
    measured: false,
    assumedAt: 1_000,
    now: 1_500,
  }),
  true,
  "a later full-height resize dismisses an assumed keyboard",
);
assertEqual(
  keyboardAssumedDismissed({
    fromResize: true,
    focused: true,
    measured: false,
    assumedAt: 1_000,
    now: 1_200,
  }),
  false,
  "the opening animation is not a dismiss",
);
assertEqual(
  keyboardCoverMeasured({
    layoutHeight: 800,
    layoutBaseline: 800,
    visualHeight: 800,
    visualBaseline: 800,
    virtualKeyboardPx: null,
  }),
  false,
  "a full viewport is not a keyboard",
);
assertEqual(
  keyboardCoverMeasured({
    layoutHeight: 800,
    layoutBaseline: 800,
    visualHeight: 480,
    visualBaseline: 800,
    stableHeight: 800,
    virtualKeyboardPx: null,
  }),
  true,
  "a shrunk visual viewport is a keyboard",
);
assertEqual(
  keyboardCoverMeasured({
    layoutHeight: 480,
    layoutBaseline: 800,
    visualHeight: 480,
    visualBaseline: 480,
    virtualKeyboardPx: null,
  }),
  true,
  "a shrunk layout is a keyboard",
);
assertEqual(
  keyboardCoverMeasured({
    layoutHeight: 800,
    layoutBaseline: 800,
    visualHeight: 800,
    visualBaseline: 800,
    stableHeight: 800,
    telegramViewportHeight: 480,
    virtualKeyboardPx: null,
  }),
  true,
  "telegram viewport height reports the keyboard",
);

console.log("telegram viewport ok");
