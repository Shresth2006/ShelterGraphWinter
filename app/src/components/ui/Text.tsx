import type { ReactElement, ReactNode } from "react";
import {
  Platform,
  Text as RNText,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
} from "react-native";
import { useLanguageStore } from "@/state/languageStore";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import {
  getTypographyStyle,
  normalizeTypographyVariant,
  type ExtendedTypographyVariant,
} from "@/theme/typography";

export type TextTone =
  | "default"
  | "muted"
  | "captionMuted"
  | "inverse"
  | "primary"
  | "navy"
  | "danger"
  | "success"
  | "warm"
  | "heavy"
  | "atmospheric";

export interface TextProps extends Omit<RNTextProps, "style"> {
  variant?: ExtendedTypographyVariant;
  tone?: TextTone;
  italic?: boolean;
  align?: "left" | "justify" | "center" | "right";
  style?: StyleProp<TextStyle>;
  children?: ReactNode;
}

const toneColors = (color: ThemeColors): Record<TextTone, string> => ({
  default: color.onSurface,
  muted: color.onSurfaceVariant,
  captionMuted: color.onSurfaceMuted,
  inverse: color.onPrimary,
  primary: color.primaryStrong,
  navy: color.primaryStrong,
  danger: color.alert,
  success: color.positiveInk,
  warm: color.warmInk,
  heavy: color.heavyInk,
  atmospheric: color.atmosphericInk,
});

function getMaxFontSizeMultiplier(variant: ExtendedTypographyVariant): number {
  const normalized = normalizeTypographyVariant(variant);
  if (normalized === "displayXl" || normalized === "displayLg") return 1.0;
  if (normalized === "bodyLg" || normalized === "bodyMd") return 1.5;
  return 1.3;
}

export function Text({
  variant = "bodyMd",
  tone = "default",
  italic,
  align,
  style,
  children,
  maxFontSizeMultiplier,
  ...rest
}: TextProps): ReactElement {
  const color = useThemeColors();
  const lang = useLanguageStore((s) => s.lang);
  const baseStyle = getTypographyStyle(variant, true, lang, { italic });

  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? getMaxFontSizeMultiplier(variant)}
      android_hyphenationFrequency={
        Platform.OS === "android"
          ? variant === "bodyMd" || variant === "bodyLg"
            ? "normal"
            : "none"
          : undefined
      }
      style={[
        baseStyle,
        { color: toneColors(color)[tone] },
        align ? { textAlign: align } : undefined,
        style,
      ]}
      {...rest}
    >
      {children}
    </RNText>
  );
}
