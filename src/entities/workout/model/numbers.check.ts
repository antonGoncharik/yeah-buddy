import {
  formatSignedPercent,
  formatSignedWeight,
  formatWeight,
  parseDecimal,
  percentChange,
} from "./numbers";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(parseDecimal(" 12,5 "), 12.5, "comma decimal");
assertEqual(parseDecimal(""), null, "blank");
assertEqual(parseDecimal("нет"), null, "not a number");
assertEqual(formatWeight(80), "80", "whole kilograms");
assertEqual(formatWeight(82.54), "82.5", "one decimal");
assertEqual(percentChange(0, 10), null, "no baseline");
assertEqual(percentChange(100, 110), 10, "ten percent");
assertEqual(formatSignedPercent(10), "+10%", "plus");
assertEqual(formatSignedPercent(-2.5), "−2.5%", "minus");
assertEqual(formatSignedPercent(0), "0%", "flat");
assertEqual(formatSignedWeight(-2.5), "−2.5", "signed weight");
assertEqual(formatSignedWeight(0), "0", "zero weight");
