import { AI_DICTATE_HEAVY, CHECK_FIELDS } from "@/shared/lib/core";

import { dictateAudioMime, readDictateAudioPart } from "./dictate-audio";
import { DICTATE_AUDIO_MAX_BYTES } from "./speech-wav";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(dictateAudioMime("audio/wav"), "audio/wav", "wav");
assertEqual(dictateAudioMime("audio/x-wav"), "audio/wav", "x-wav");
assertEqual(
  dictateAudioMime("AUDIO/WAV; charset=binary"),
  "audio/wav",
  "wav case",
);
assertEqual(
  dictateAudioMime("audio/ogg; codecs=opus"),
  "audio/ogg",
  "opus ogg",
);
assertEqual(dictateAudioMime("audio/webm"), "audio/webm", "webm");
assertEqual(dictateAudioMime("audio/mp4"), "audio/mp4", "mp4");
assertEqual(dictateAudioMime("audio/mpeg"), "audio/mp3", "mpeg");
assertEqual(dictateAudioMime("image/jpeg"), null, "photo is not speech");
assertEqual(dictateAudioMime(""), null, "empty mime");
assertEqual(dictateAudioMime("video/mp4"), null, "video is not a voice note");

function formRequest(file: Blob | null) {
  const body = new FormData();
  if (file) {
    body.set("audio", file, "note.webm");
  }
  return new Request("https://app.test/api/ai/dictate", {
    method: "POST",
    body,
  });
}

export default (async () => {
  const plain = await readDictateAudioPart(
    new Request("https://app.test/api/ai/dictate", {
      method: "POST",
      body: "{}",
      headers: { "content-type": "application/json" },
    }),
  );
  assertEqual(plain, { ok: false, error: CHECK_FIELDS }, "json is not audio");

  const empty = await readDictateAudioPart(formRequest(null));
  assertEqual(empty, { ok: false, error: CHECK_FIELDS }, "missing file");

  const unknown = await readDictateAudioPart(
    formRequest(
      new Blob([new Uint8Array(40)], { type: "application/octet-stream" }),
    ),
  );
  assertEqual(unknown, { ok: false, error: CHECK_FIELDS }, "unknown mime");

  const heavy = await readDictateAudioPart(
    formRequest(
      new Blob([new Uint8Array(DICTATE_AUDIO_MAX_BYTES + 1)], {
        type: "audio/webm",
      }),
    ),
  );
  assertEqual(heavy, { ok: false, error: AI_DICTATE_HEAVY }, "heavy audio");

  const bytes = new Uint8Array(40).fill(3);
  const ok = await readDictateAudioPart(
    formRequest(new Blob([bytes], { type: "audio/webm;codecs=opus" })),
  );
  assertEqual(ok.ok, true, "webm accepted");
  if (ok.ok) {
    assertEqual(ok.mimeType, "audio/webm", "codec stripped");
    assertEqual(ok.data, Buffer.from(bytes).toString("base64"), "audio bytes");
  }
})();
