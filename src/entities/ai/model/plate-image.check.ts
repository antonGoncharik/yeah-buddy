import { CHECK_FIELDS } from "@/shared/lib/core";

import { PLATE_IMAGE_MAX_BYTES, readPlateImagePart } from "./plate-image";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function formRequest(file: Blob | null, field = "image") {
  const body = new FormData();
  if (file) {
    body.set(field, file, "plate.jpg");
  }
  return new Request("https://app.test/api/ai/plate", { method: "POST", body });
}

export default (async () => {
  const plain = await readPlateImagePart(
    new Request("https://app.test/api/ai/plate", {
      method: "POST",
      body: "{}",
      headers: { "content-type": "application/json" },
    }),
  );
  assertEqual(plain, { ok: false, error: CHECK_FIELDS }, "json is not a photo");

  const tiny = await readPlateImagePart(
    formRequest(new Blob([new Uint8Array(8)], { type: "image/jpeg" })),
  );
  assertEqual(tiny, { ok: false, error: CHECK_FIELDS }, "tiny photo");

  const gif = await readPlateImagePart(
    formRequest(new Blob([new Uint8Array(40)], { type: "image/gif" })),
  );
  assertEqual(
    gif,
    { ok: false, error: CHECK_FIELDS },
    "gif is not a plate photo",
  );

  const heavy = await readPlateImagePart(
    formRequest(
      new Blob([new Uint8Array(PLATE_IMAGE_MAX_BYTES + 1)], {
        type: "image/jpeg",
      }),
    ),
  );
  assertEqual(
    heavy,
    { ok: false, error: "Фото слишком тяжёлое." },
    "heavy photo",
  );

  const bytes = new Uint8Array(40).fill(7);
  const ok = await readPlateImagePart(
    formRequest(new Blob([bytes], { type: "image/jpg" })),
  );
  assertEqual(ok.ok, true, "jpg alias");
  if (ok.ok) {
    assertEqual(ok.mimeType, "image/jpeg", "jpg becomes jpeg");
    assertEqual(ok.data, Buffer.from(bytes).toString("base64"), "bytes");
  }
})();
