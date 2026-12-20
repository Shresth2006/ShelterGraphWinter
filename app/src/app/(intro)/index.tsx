import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ButtonPrimary, ButtonSecondary, ButtonText } from "@/components/ui/Button";
import { Icon, type WinterIconName } from "@/components/ui/Icon";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { WatercolorWash } from "@/components/ui/WatercolorWash";
import { useAppStore } from "@/state/appStore";
import { getElevationStyle, radius, space } from "@/theme/tokens";

const SLIDES: { titleKey: string; bodyKey: string; icon: WinterIconName }[] = [
  { titleKey: "title.intro1", bodyKey: "msg.intro1", icon: "house-line" },
  { titleKey: "title.intro2", bodyKey: "msg.intro2", icon: "hand-heart" },
  { titleKey: "title.intro3", bodyKey: "msg.intro3", icon: "warning-circle" },
];

export default function IntroScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ replay?: string }>();
  const setHasSeenIntro = useAppStore((s) => s.setHasSeenIntro);
  const [index, setIndex] = useState(0);

  const isReplay = params.replay === "1";
  const slide = SLIDES[index] ?? SLIDES[0]!;
  const isLast = index === SLIDES.length - 1;

  const finish = () => {
    setHasSeenIntro(true);
    if (isReplay) {
      router.back();
    } else {
      router.replace("/(auth)/welcome");
    }
  };

  return (
    <PaperBackground>
      <View
        style={[
          styles.container,
          { paddingTop: insets.top + space.md, paddingBottom: Math.max(insets.bottom, space.lg) },
        ]}
      >
        <View style={styles.topRow}>
          <LanguageToggle />
          <ButtonText label={t("btn.skip")} onPress={finish} />
        </View>

        <View
          style={styles.center}
          accessible
          accessibilityLabel={`${index + 1} / ${SLIDES.length}, ${t(slide.titleKey)}, ${t(slide.bodyKey)}`}
        >
          <View style={[styles.washWrap, getElevationStyle("ring")]}>
            <WatercolorWash size={120}>
              <Icon name={slide.icon} size={36} colorToken="surface" />
            </WatercolorWash>
          </View>
          <Text variant="displayMd" align="center">
            {t(slide.titleKey)}
          </Text>
          <Text variant="bodyLg" tone="muted" align="center">
            {t(slide.bodyKey)}
          </Text>
        </View>

        {isLast ? <NoticeBanner variant="disclaimer" message={t("msg.disclaimerSlim")} /> : null}

        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <Pressable
              key={s.titleKey}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1} / ${SLIDES.length}`}
              onPress={() => setIndex(i)}
              style={[styles.dot, i === index ? styles.dotActive : undefined]}
            />
          ))}
        </View>

        <View style={styles.footer}>
          {isLast ? (
            <ButtonPrimary label={t("btn.getStarted")} onPress={finish} />
          ) : (
            <ButtonSecondary
              label={t("btn.next")}
              icon="arrow-right"
              onPress={() => setIndex((prev) => Math.min(SLIDES.length - 1, prev + 1))}
            />
          )}
        </View>
      </View>
    </PaperBackground>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      paddingHorizontal: space.gutter,
      justifyContent: "space-between",
      gap: space.md,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: space.md,
      paddingHorizontal: space.md,
    },
    washWrap: {
      borderRadius: radius.full,
      marginBottom: space.sm,
    },
    dots: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: space.sm,
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: radius.full,
      backgroundColor: color.inkFaint,
    },
    dotActive: {
      width: 24,
      backgroundColor: color.primaryStrong,
    },
    footer: {
      paddingTop: space.sm,
    },
  });
