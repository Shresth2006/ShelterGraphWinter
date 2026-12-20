import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { useLanguageStore } from "@/state/languageStore";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { Text } from "./Text";

export interface LanguageToggleProps {
  testID?: string;
}

export function LanguageToggle({ testID = "language-toggle" }: LanguageToggleProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const lang = useLanguageStore((s) => s.lang);
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  const a11yLabel = t("msg.langSwitch", {
    current: lang === "en" ? "English" : "हिन्दी",
    next: lang === "en" ? "हिन्दी" : "English",
  });

  return (
    <View
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={a11yLabel}
      style={styles.pillWrap}
    >
      <Pressable
        testID={`${testID}-en`}
        accessibilityRole="radio"
        accessibilityLabel="English"
        accessibilityState={{ selected: lang === "en" }}
        onPress={() => {
          if (lang !== "en") void setLanguage("en");
        }}
        style={[styles.segment, lang === "en" ? styles.segmentActive : undefined]}
      >
        <Text variant="labelMd" tone={lang === "en" ? "primary" : "muted"} numberOfLines={1}>
          EN
        </Text>
      </Pressable>

      <Pressable
        testID={`${testID}-hi`}
        accessibilityRole="radio"
        accessibilityLabel="हिन्दी"
        accessibilityState={{ selected: lang === "hi" }}
        onPress={() => {
          if (lang !== "hi") void setLanguage("hi");
        }}
        style={[styles.segment, lang === "hi" ? styles.segmentActive : undefined]}
      >
        <Text variant="labelMd" tone={lang === "hi" ? "primary" : "muted"} numberOfLines={1}>
          हिं
        </Text>
      </Pressable>
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    pillWrap: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: color.tintNeutral,
      borderRadius: radius.full,
      padding: space.xs,
      minHeight: 48,
    },
    segment: {
      minHeight: 48,
      minWidth: 48,
      paddingHorizontal: space.xs,
      borderRadius: radius.full,
      alignItems: "center",
      justifyContent: "center",
    },
    segmentActive: {
      backgroundColor: color.surfaceAlt,
      ...getElevationStyle("iconButton"),
    },
  });
