"use client";

import { useEffect, useState } from "react";
import { readSettingsPayload } from "@/entities/user";
import { type ProgramPresetId, parseGrantedPrograms } from "@/entities/workout";
import { cachedGet } from "@/shared/api";

export function useGrantedPrograms() {
  const [granted, setGranted] = useState<ProgramPresetId[]>([]);

  useEffect(() => {
    void cachedGet("/api/settings", (data) => {
      const settings = readSettingsPayload(data);
      if (!settings) {
        return false;
      }
      setGranted(parseGrantedPrograms(settings.granted_programs));
      return true;
    }).catch(() => {
      setGranted([]);
    });
  }, []);

  return granted;
}
