import { parseBackdrop, parsePalette, parseTheme } from "./theme";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(parseTheme("dark"), "dark", "dark stays");
assertEqual(parseTheme("nope"), "light", "an unknown theme is light");
assertEqual(parseTheme(null), "light", "no theme is light");
assertEqual(parsePalette("forest"), "forest", "forest stays");
assertEqual(parsePalette("cobalt"), "cobalt", "cobalt stays");
assertEqual(parsePalette("neon"), "warm", "an unknown palette is warm");
assertEqual(parseBackdrop("clean"), "clean", "clean stays");
assertEqual(parseBackdrop("glow"), "glow", "glow stays");
assertEqual(parseBackdrop(undefined), "doodles", "no backdrop is doodles");

console.log("theme ok");
