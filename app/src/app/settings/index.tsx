import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { ListRow } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useAppearance, type Appearance } from "@/theme/appearance";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Text } from "@/components/ui/Text";
import { space } from "@/theme/tokens";

export default function SettingsHomeScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const preference = useAppearance((s) => s.preference);
  const setPreference = useAppearance((s) => s.setPreference);

  return (
    <PaperBackground>
      <TopAppBar title={t("title.settings")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="label">{t("title.appearance")}</Text>
        <ChipStrip<Appearance>
          value={preference}
          onChange={setPreference}
          options={[
            { value: "light", label: t("label.appearanceLight") },
            { value: "dark", label: t("label.appearanceDark") },
            { value: "system", label: t("label.appearanceSystem") },
          ]}
        />
        <ListRow
          leadingIcon="translate"
          title={t("label.language")}
          onPress={() => router.push("/settings/language")}
        />
        <ListRow
          leadingIcon="warning-circle"
          title={t("title.onboardingNotif")}
          onPress={() => router.push("/settings/notifications")}
        />
        <ListRow
          leadingIcon="map-pin"
          title={t("title.location")}
          onPress={() => router.push("/settings/location")}
        />
        <ListRow
          leadingIcon="wheelchair"
          title={t("title.accessibility")}
          onPress={() => router.push("/settings/accessibility")}
        />
        <ListRow
          leadingIcon="stack"
          title={t("title.dataStorage")}
          onPress={() => router.push("/settings/data")}
        />
        <ListRow
          leadingIcon="info"
          title={t("title.about")}
          onPress={() => router.push("/settings/about")}
        />
        <ListRow
          leadingIcon="shield-check"
          title={t("title.legal")}
          onPress={() => router.push("/settings/legal")}
        />
        <ListRow
          leadingIcon="hand-heart"
          title={t("title.help")}
          onPress={() => router.push("/settings/help")}
        />
        <ListRow
          leadingIcon="flask"
          title={t("title.devPanel")}
          onPress={() => router.push("/settings/developer")}
        />
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.gutter,
    gap: space.sm,
    paddingBottom: space.xxl,
  },
});
