"use client";

import { AI_PLATE_RETRY } from "@/shared/lib/core";
import { Button } from "@/shared/ui/button";
import { OfflineCaptureHint } from "@/shared/ui/offline-capture-hint";
import { ScreenLoading } from "@/shared/ui/screen-status";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { PlateDraftPanel, PlateFoodPicker } from "@/widgets/day";
import { PlateCameraBar } from "./plate-camera-bar";
import { PlateLiveCamera } from "./plate-live-camera";
import { PlateStatusCopy } from "./plate-status";
import { usePlateScreen } from "./use-plate-screen";

export function PlateScreen({
  mealId,
  date,
  doneHref,
  configured,
  remaining,
  chatDraftToken,
}: {
  mealId: string;
  date: string;
  doneHref: string;
  configured: boolean;
  remaining: number | null;
  chatDraftToken?: string | null;
}) {
  const plate = usePlateScreen({
    mealId,
    date,
    doneHref,
    configured,
    remaining,
    chatDraftToken,
  });
  const cameraPrimary =
    plate.view.status === "idle" ||
    plate.view.status === "empty" ||
    (plate.view.status === "error" && !plate.canRetryLast);
  const showSave =
    plate.view.status === "draft" || plate.view.status === "saving";
  const showSticky = showSave || plate.canRetryLast || !plate.cameraOff;

  return (
    <>
      {plate.workingTitle ? (
        <ScreenLoading title={plate.workingTitle} cover plain />
      ) : null}

      {plate.liveCamera ? (
        <PlateLiveCamera
          stream={plate.liveStream}
          onCapture={plate.captureLive}
          onCancel={plate.closeLiveCamera}
        />
      ) : null}

      {plate.picker ? (
        <PlateFoodPicker
          title={
            plate.picker.mode === "replace" ? "Другой продукт" : "Из своей базы"
          }
          onPick={plate.pickFood}
          onClose={() => plate.setPicker(null)}
        />
      ) : null}

      <div className="screen-pad-x flex flex-col gap-4 pb-40">
        <OfflineCaptureHint />
        {plate.previewUrl ? (
          <div className="card-surface overflow-hidden p-1.5">
            {/* biome-ignore lint/performance/noImgElement: local object URL, not a remote asset */}
            <img
              src={plate.previewUrl}
              alt="Фото тарелки"
              className="max-h-80 w-full rounded-[1.125rem] bg-muted/50 object-contain"
            />
          </div>
        ) : null}

        <PlateStatusCopy
          idle={plate.view.status === "idle"}
          unavailable={plate.unavailable}
          exhausted={plate.exhausted}
          empty={plate.empty}
          remaining={plate.remaining}
        />

        <PlateDraftPanel
          items={plate.items}
          busy={plate.busy}
          error={plate.error}
          canAddFood={plate.canAddFood}
          onReorder={plate.reorderItems}
          onGrams={plate.setGrams}
          onGramsMode={plate.setGramsMode}
          onRemove={plate.removeItem}
          onChangeFood={(rowId) => plate.setPicker({ mode: "replace", rowId })}
          onToLump={plate.toLump}
          onPatchLump={plate.patchLump}
          onAddLump={plate.addLump}
          onAddFood={() => plate.setPicker({ mode: "add" })}
        />
      </div>

      {showSticky ? (
        <StickyActions>
          {showSave ? (
            <Button
              className="h-14 w-full text-lg"
              disabled={plate.busy || plate.items.length === 0}
              onClick={() => void plate.save()}
            >
              {plate.view.status === "saving" ? "Сохранение…" : "Сохранить всё"}
            </Button>
          ) : null}

          {plate.canRetryLast ? (
            <Button
              type="button"
              className="h-14 w-full text-lg"
              disabled={plate.busy}
              onClick={plate.retry}
            >
              {AI_PLATE_RETRY}
            </Button>
          ) : null}

          {plate.cameraOff ? null : (
            <div data-keyboard-secondary>
              <PlateCameraBar
                busy={plate.busy}
                cameraPrimary={cameraPrimary}
                status={plate.view.status}
                cameraId={plate.cameraId}
                galleryId={plate.galleryId}
                cameraRef={plate.cameraRef}
                galleryRef={plate.galleryRef}
                onStartLiveCamera={() => void plate.startLiveCamera()}
                onFile={(file) => void plate.onFile(file)}
              />
            </div>
          )}
        </StickyActions>
      ) : null}
    </>
  );
}
