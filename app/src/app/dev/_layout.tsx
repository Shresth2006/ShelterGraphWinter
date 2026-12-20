import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { TopAppBar } from "../../components/ui/NavigationChrome";

export default function DevLayout() {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={styles.container}>
      <TopAppBar title={t("title.devPanel")} onBack={() => router.back()} />
      <Stack screenOptions={{ headerShown: false, animation: "none" }}>
        <Stack.Screen name="panel" />
        <Stack.Screen name="gallery" />
        <Stack.Screen name="perf-bench" />
      </Stack>
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: color.surface,
    },
  });
