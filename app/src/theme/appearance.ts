import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { color } from "./tokens";

export type Appearance = "light" | "dark" | "system";
export type ThemeColors = { [K in keyof typeof color]: string };
export const midnight: ThemeColors = {
  ...color,
  primary: "#FF913D",
  primaryStrong: "#FF913D",
  onPrimary: "#211C19",
  surface: "#10151D",
  surfaceAlt: "#1C2430",
  surfaceAlt2: "#242D39",
  onSurface: "#F5F7FA",
  onSurfaceVariant: "#AAB4C2",
  onSurfaceMuted: "#AAB4C2",
  border: "#303A48",
  inkFaint: "#8994A5",
  accentSoft: "#633B26",
  atmospheric: "#B4A7CC",
  atmosphericInk: "#FFAA65",
  positiveInk: "#6DD6A0",
  semanticPositive: "#6DD6A0",
  heavyInk: "#B3C7DD",
  warmInk: "#FFB795",
  alert: "#FF9889",
  tintPrimary: "#462F23",
  tintNeutral: "#303A48",
  tintAtmospheric: "#382C2B",
  tintPositive: "#203E33",
  tintHeavy: "#263744",
  tintWarm: "#49312C",
  tintAlert: "#4C2B2C",
  inputFill: "#242D39",
  navFill: "#1C2430",
  scrim: "#00000099",
  mapLand: "#151D27",
  mapWater: "#24394F",
  mapPark: "#253A35",
  mapBuilding: "#29323F",
  mapRoad: "#354251",
  mapRoadCasing: "#202B38",
  mapLabel: "#C4CEDB",
  mapLabelHalo: "#10151D",
};
export const useAppearance = create<{
  preference: Appearance;
  setPreference: (preference: Appearance) => void;
}>()(
  persist((set) => ({ preference: "system", setPreference: (preference) => set({ preference }) }), {
    name: "winterlink.appearance",
    storage: createJSONStorage(() => AsyncStorage),
  }),
);
export function useDarkMode() {
  const preference = useAppearance((state) => state.preference);
  const system = useColorScheme();
  return preference === "dark" || (preference === "system" && system === "dark");
}
export function useThemeColors(): ThemeColors {
  return useDarkMode() ? midnight : color;
}

export const landscapeColors = {
  light: {
    far: "#E7BA9E",
    near: "#CD9274",
    ground: "#EACCB1",
    tree: "#899374",
    sun: "#FFD49C",
    snow: "#FFF2D9",
    roof: "#A64B30",
    wall: "#F5E0C5",
    door: "#9F563B",
    window: "#DAA05D",
    path: "#FAE5C9",
  },
  dark: {
    far: "#303E55",
    near: "#243347",
    ground: "#182634",
    tree: "#45606A",
    sun: "#E3EAF5",
    snow: "#879BB0",
    roof: "#B85D33",
    wall: "#875239",
    door: "#FFBA6B",
    window: "#FFD185",
    path: "#A47B53",
  },
};
