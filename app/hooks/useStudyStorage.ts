"use client";

import { useEffect, useState } from "react";
import {
  createInitialState,
  parseSavedState,
  restoreFromStorageMap,
  serializeSavedState,
  STORAGE_KEYS,
  STORAGE_KEY_V4,
  type PersistenceDeps,
} from "../../lib/persistence";

type SaveStatus = "pending" | "saved" | "error" | "unsupported-future";

export function useStudyStorage(deps: PersistenceDeps & { getStorage: () => Storage }) {
  const [state, setState] = useState(createInitialState);
  const [hydrated, setHydrated] = useState(false);
  const [onboarding, setOnboarding] = useState(false);
  const [canWrite, setCanWrite] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("pending");
  const [calculationNow, setCalculationNow] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const source = deps.getStorage();
        const storage = Object.fromEntries(STORAGE_KEYS.map((key) => [key, source.getItem(key)]));
        const restored = restoreFromStorageMap(storage, deps);
        setState(restored.state);
        setCanWrite(restored.canWrite);
        setOnboarding(restored.status === "fresh" || restored.status === "corrupted");
        if (!restored.canWrite) setSaveStatus("unsupported-future");
      } catch {
        setSaveStatus("error");
        setOnboarding(true);
      }
      setCalculationNow(Date.now());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [deps]);

  useEffect(() => {
    if (!hydrated || onboarding || !canWrite) return;
    function save() {
      window.removeEventListener("pagehide", save);
      try {
        deps.getStorage().setItem(STORAGE_KEY_V4, serializeSavedState(state));
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    }
    const timer = window.setTimeout(save, 0);
    if (state.activeGrade === "1") window.addEventListener("pagehide", save);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", save);
    };
  }, [hydrated, onboarding, canWrite, state, deps]);

  function importStudyJson(raw: string) {
    const parsed = parseSavedState(raw, deps);
    if (!parsed) return false;
    setState(parsed);
    setOnboarding(false);
    setCalculationNow(Date.now());
    return true;
  }

  function resetStorage() {
    try {
      const storage = deps.getStorage();
      for (const key of STORAGE_KEYS) storage.removeItem(key);
      setCanWrite(true);
      setSaveStatus("pending");
    } catch {
      setCanWrite(false);
      setSaveStatus("error");
    }
    setState(createInitialState());
    setCalculationNow(Date.now());
    setOnboarding(true);
  }

  return {
    state, setState, hydrated, onboarding, setOnboarding, saveStatus,
    calculationNow, setCalculationNow, importStudyJson, resetStorage,
  };
}
