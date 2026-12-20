import type { TextStyle } from "react-native";
import { generatedTokens, typeTokens } from "./tokens";
import type { TypographyToken } from "./tokens";

export type SupportedTypographyLang = "en" | "hi";

export type ExtendedTypographyVariant =
  TypographyToken | "headlineLg" | "cardTitle" | "label" | "caption" | "monoData" | "tabLabel";

/**
 * Android requires a distinct fontFamily string per weight rather than fontWeight.
 * Map (family, weight) from design.md v3 tokens to loaded @expo-google-fonts names.
 */
export const FONT_FAMILY_MAP: Record<string, Record<number, string>> = {
  Fraunces: {
    400: "Fraunces_400Regular",
    500: "Fraunces_500Medium",
  },
  Inter: {
    400: "Inter_400Regular",
    500: "Inter_500Medium",
    600: "Inter_600SemiBold",
  },
  "Noto Serif Devanagari": {
    400: "NotoSerifDevanagari_400Regular",
    500: "NotoSerifDevanagari_500Medium",
  },
  "Noto Sans Devanagari": {
    400: "NotoSansDevanagari_400Regular",
    500: "NotoSansDevanagari_500Medium",
    600: "NotoSansDevanagari_600SemiBold",
  },
};

export const FALLBACK_FONT_FAMILY = "System";

const VARIANT_ALIAS_MAP: Record<ExtendedTypographyVariant, TypographyToken> = {
  displayXl: "displayXl",
  displayLg: "displayLg",
  displayMd: "displayMd",
  headlineMd: "headlineMd",
  bodyLg: "bodyLg",
  bodyMd: "bodyMd",
  bodyNumeric: "bodyNumeric",
  dataSm: "dataSm",
  captionItalic: "captionItalic",
  labelEyebrow: "labelEyebrow",
  labelMeta: "labelMeta",
  labelMd: "labelMd",
  labelChip: "labelChip",
  button: "button",
  headlineLg: "displayMd",
  cardTitle: "headlineMd",
  label: "labelMd",
  caption: "captionItalic",
  monoData: "dataSm",
  tabLabel: "labelMd",
};

export function normalizeTypographyVariant(variant: ExtendedTypographyVariant): TypographyToken {
  return VARIANT_ALIAS_MAP[variant] ?? "bodyMd";
}

export function resolveFontFamily(
  fontFamily: string,
  fontWeight: number,
  fontsLoaded = true,
  lang: SupportedTypographyLang = "en",
  italic = false,
): string {
  if (!fontsLoaded) return FALLBACK_FONT_FAMILY;
  if (lang === "hi") {
    const hiFamily =
      fontFamily === "Fraunces" ? generatedTokens.fontsHi.serif : generatedTokens.fontsHi.sans;
    return (
      FONT_FAMILY_MAP[hiFamily]?.[fontWeight] ??
      FONT_FAMILY_MAP[hiFamily]?.[400] ??
      FALLBACK_FONT_FAMILY
    );
  }
  if (italic && fontFamily === "Fraunces") {
    return "Fraunces_400Regular_Italic";
  }
  return (
    FONT_FAMILY_MAP[fontFamily]?.[fontWeight] ??
    FONT_FAMILY_MAP[fontFamily]?.[400] ??
    FALLBACK_FONT_FAMILY
  );
}

export function getTypographyStyle(
  variant: ExtendedTypographyVariant,
  fontsLoaded = true,
  lang: SupportedTypographyLang = "en",
  options?: { italic?: boolean },
): TextStyle {
  const normalized = normalizeTypographyVariant(variant);
  const token = typeTokens[normalized];
  const isHindi = lang === "hi";
  const wantsItalic = !isHindi && (options?.italic ?? normalized === "captionItalic");
  const isTabular = normalized === "dataSm" || normalized === "bodyNumeric";

  return {
    fontFamily: resolveFontFamily(
      token.fontFamily,
      token.fontWeight,
      fontsLoaded,
      lang,
      wantsItalic,
    ),
    fontSize: token.fontSize,
    lineHeight: isHindi
      ? Math.max(
          token.lineHeight,
          Math.ceil(token.fontSize * generatedTokens.fontsHi.lineHeightMultiplier),
        )
      : token.lineHeight,
    letterSpacing: isHindi ? 0 : token.letterSpacing,
    ...(isTabular ? { fontVariant: ["tabular-nums"] as "tabular-nums"[] } : {}),
  };
}

export const type: Record<ExtendedTypographyVariant, TextStyle> = {
  displayXl: getTypographyStyle("displayXl"),
  displayLg: getTypographyStyle("displayLg"),
  displayMd: getTypographyStyle("displayMd"),
  headlineMd: getTypographyStyle("headlineMd"),
  bodyLg: getTypographyStyle("bodyLg"),
  bodyMd: getTypographyStyle("bodyMd"),
  bodyNumeric: getTypographyStyle("bodyNumeric"),
  dataSm: getTypographyStyle("dataSm"),
  captionItalic: getTypographyStyle("captionItalic"),
  labelEyebrow: getTypographyStyle("labelEyebrow"),
  labelMeta: getTypographyStyle("labelMeta"),
  labelMd: getTypographyStyle("labelMd"),
  labelChip: getTypographyStyle("labelChip"),
  button: getTypographyStyle("button"),
  headlineLg: getTypographyStyle("headlineLg"),
  cardTitle: getTypographyStyle("cardTitle"),
  label: getTypographyStyle("label"),
  caption: getTypographyStyle("caption"),
  monoData: getTypographyStyle("monoData"),
  tabLabel: getTypographyStyle("tabLabel"),
};
