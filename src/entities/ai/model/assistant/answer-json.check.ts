import {
  AnswerJsonError,
  createAnswerJsonReader,
  readAnswerField,
} from "./answer-json";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function assert(condition: boolean, label: string) {
  if (!condition) {
    throw new Error(label);
  }
}

function collect(chunks: string[]): { deltas: string; answer: string } {
  const reader = createAnswerJsonReader();
  let deltas = "";
  for (const chunk of chunks) {
    deltas += reader.push(chunk);
  }
  assert(reader.isDone(), "answer string closed");
  return { deltas, answer: readAnswerField(reader.rawText()) };
}

const plain = collect(['{"ans', 'wer": "Белок за эти месяцы', ' вырос."}']);
assertEqual(plain.deltas, "Белок за эти месяцы вырос.", "split key and text");
assertEqual(plain.answer, plain.deltas, "parsed answer matches the stream");

const escaped = collect(['{"answer":"строка\\', 'nи \\"кавычки\\""}']);
assertEqual(
  escaped.answer,
  'строка\nи "кавычки"',
  "escapes split across chunks",
);
assertEqual(escaped.deltas, escaped.answer, "escaped deltas match");

const unicode = collect(['{"answer":"\\u043f\\u0440', 'ивет"}']);
assertEqual(unicode.answer, "привет", "unicode escapes");
assertEqual(unicode.deltas, unicode.answer, "unicode deltas match");

const emoji = collect(['{"answer":"\\uD83D\\uDE00 ок"}']);
assertEqual(emoji.answer, "😀 ок", "surrogate pair");

const lateBrace = collect(['{"answer":"готово"', "}"]);
assertEqual(lateBrace.answer, "готово", "closing brace arrives later");
assertEqual(lateBrace.deltas, "готово", "no extra text after the string");

const trimmed = collect(['{"answer":"  края  "}']);
assertEqual(
  trimmed.deltas,
  "  края  ",
  "stream keeps spaces inside the string",
);
assertEqual(trimmed.answer, "края", "final answer trims like the schema");

const cut = createAnswerJsonReader();
cut.push('{"answer":"не закон');
assert(!cut.isDone(), "cut stream is not done");
let rejected = false;
try {
  readAnswerField(cut.rawText());
} catch (error) {
  rejected = error instanceof AnswerJsonError;
}
assert(rejected, "cut json is not an answer");

console.log("answer json ok");
