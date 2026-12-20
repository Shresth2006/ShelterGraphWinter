import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ButtonPrimary } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { useAppStore } from "@/state/appStore";
import { useLanguageStore } from "@/state/languageStore";
import { getElevationStyle, radius, space } from "@/theme/tokens";

export default function OnboardingLanguageScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();
  const lang = useLanguageStore((s) => s.lang);
  const setLanguage = useLanguageStore((s) => s.setLanguage);
  const updatePrefs = useAppStore((s) => s.updatePrefs);
  const setOnboardingStep = useAppStore((s) => s.setOnboardingStep);

  const pick = (next: "en" | "hi") => {
    void setLanguage(next);
    updatePrefs({ language: next });
  };

  return (
    <PaperBackground>
      <TopAppBar title={t("title.onboardingLanguage")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.tiles}>
          {(["en", "hi"] as const).map((code) => {
            const active = lang === code;
            return (
              <Pressable
                key={code}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => pick(code)}
                style={[
                  styles.tile,
                  getElevationStyle("card"),
                  active ? styles.tileActive : undefined,
                ]}
              >
                <Text variant="headlineMd" tone={active ? "inverse" : "default"}>
                  {code === "en" ? "English" : "हिन्दी"}
                </Text>
                {active ? <Icon name="check-circle" size={22} colorToken="onPrimary" /> : null}
              </Pressable>
            );
          })}
        </View>
        <ButtonPrimary
          label={t("btn.next")}
          icon="arrow-right"
          onPress={() => {
            setOnboardingStep("how-it-works");
            router.push("/(onboarding)/how-it-works");
          }}
        />
      </ScrollView>
    </PaperBackground>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    content: {
      padding: space.gutter,
      gap: space.lg,
    },
    tiles: {
      gap: space.md,
    },
    tile: {
      minHeight: 72,
      borderRadius: radius.lg,
      backgroundColor: color.surfaceAlt,
      paddingHorizontal: space.lg,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    tileActive: {
      backgroundColor: color.primaryStrong,
    },
  });
