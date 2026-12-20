import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { useAppStore } from "@/state/appStore";
import { motion } from "./tokens";

export interface MotionSettings {
  reduceMotion: boolean;
  sheetMs: number;
  ringMs: number;
}

/**
 * Shared Warm Paper motion hook (tasks.md UI-8 / design.md §12).
 * Uses 150 ms / 220 ms durations, or 0 ms when Accessibility Reduce Motion is enabled.
 */
export function useMotion(): MotionSettings {
  const [systemReduceMotion, setReduceMotion] = useState(false);
  const preference = useAppStore((state) => state.prefs.reduceMotion);
  const reduceMotion = systemReduceMotion || preference;

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled?.().then((enabled) => {
      if (active) setReduceMotion(Boolean(enabled));
    });
    const sub = AccessibilityInfo.addEventListener?.("reduceMotionChanged", (enabled) => {
      setReduceMotion(Boolean(enabled));
    });
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  return {
    reduceMotion,
    sheetMs: reduceMotion ? 0 : motion.fast,
    ringMs: reduceMotion ? 0 : motion.base,
  };
}
