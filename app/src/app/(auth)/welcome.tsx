import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { roleHome, type Role } from "@/auth/roleRouting";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonPrimary, ButtonSecondary, ButtonText } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Icon } from "@/components/ui/Icon";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { WatercolorWash } from "@/components/ui/WatercolorWash";
import { environment } from "@/config/environment";
import { useAppStore } from "@/state/appStore";
import { useDevScenarioStore } from "@/state/stores";
import { getElevationStyle, radius, space } from "@/theme/tokens";

export default function WelcomeScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setGuestMode = useAppStore((s) => s.setGuestMode);
  const onboardingComplete = useAppStore((s) => s.onboarding.complete);
  const scenario = useDevScenarioStore();
  const [demoSheetOpen, setDemoSheetOpen] = useState(false);

  // A live build (EXPO_PUBLIC_USE_MOCKS=false) must never offer or fall back to demo data.
  const showDemo = environment.useMocks && (environment.enableDevPanel || scenario.useMocks);

  const handleGuest = () => {
    setGuestMode(true);
    if (onboardingComplete) {
      router.replace("/community");
    } else {
      router.push("/(onboarding)/language");
    }
  };

  const handleOpenDemoRole = () => {
    if (!environment.useMocks) return;
    scenario.setUseMocks(true);
    setGuestMode(false);
    setDemoSheetOpen(false);
    const target = roleHome(scenario.activeRole);
    if (target) router.replace(target);
  };

  return (
    <PaperBackground>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.md, paddingBottom: Math.max(insets.bottom, space.xl) },
        ]}
      >
        <View style={styles.topRow}>
          <LanguageToggle />
        </View>

        <View style={styles.hero}>
          <View style={[styles.washWrap, getElevationStyle("ring")]}>
            <WatercolorWash size={112}>
              <Icon name="house-line" size={36} colorToken="surface" />
            </WatercolorWash>
          </View>
          <Text variant="displayLg" align="center">
            {t("title.app")}
          </Text>
          <Text variant="bodyLg" tone="muted" align="center">
            {t("title.welcomeTagline")}
          </Text>
        </View>

        <View style={styles.actions}>
          <ButtonPrimary label={t("btn.signIn")} onPress={() => router.push("/(auth)/login")} />
          <ButtonSecondary label={t("btn.exploreGuest")} icon="eye" onPress={handleGuest} />
          {showDemo ? (
            <ButtonSecondary
              label={t("btn.tryDemo")}
              icon="flask"
              onPress={() => setDemoSheetOpen(true)}
            />
          ) : null}
          <ButtonText
            label={t("btn.needAccount")}
            onPress={() => router.push("/(auth)/request-access")}
          />
        </View>

        <Text variant="captionItalic" tone="muted" align="center">
          v1.0.0
        </Text>
      </ScrollView>

      <BottomSheet
        visible={demoSheetOpen}
        title={t("label.demoConsole")}
        onClose={() => setDemoSheetOpen(false)}
        confirmAction={{
          label: t("btn.continue"),
          onConfirm: handleOpenDemoRole,
        }}
      >
        <ChipStrip<Role>
          value={scenario.activeRole}
          onChange={(role) => scenario.setActiveRole(role)}
          options={[
            { value: "COMMUNITY", label: t("role.community") },
            { value: "COORDINATOR", label: t("role.coordinator") },
            { value: "RESPONDER", label: t("role.responder") },
          ]}
        />
      </BottomSheet>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: space.gutter,
    justifyContent: "space-between",
    gap: space.lg,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  hero: {
    alignItems: "center",
    gap: space.md,
    paddingVertical: space.lg,
  },
  washWrap: {
    borderRadius: radius.full,
  },
  actions: {
    gap: space.sm,
    alignItems: "stretch",
  },
});
