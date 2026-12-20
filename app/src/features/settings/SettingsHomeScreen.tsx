import { useMemo as useThemeMemo, useState, type ReactElement } from "react";
import { ScrollView, StyleSheet, Switch, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/auth/AuthProvider";
import { useMembership } from "@/auth/MembershipProvider";
import { ButtonPrimary, ButtonSecondary, ButtonText } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badges";
import { Card, ListRow } from "@/components/ui/ListRow";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { getIndianNationalPhoneNumber } from "@/lib/phone";
import { useAppStore } from "@/state/appStore";
import { useAppearance, useDarkMode, useThemeColors, type ThemeColors } from "@/theme/appearance";
import { radius, space } from "@/theme/tokens";

type SettingsHomeScreenProps = {
  showBack?: boolean;
};

export default function SettingsHomeScreen({
  showBack = true,
}: SettingsHomeScreenProps): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const auth = useAuth();
  const { membership } = useMembership();
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const isDark = useDarkMode();
  const setPreference = useAppearance((state) => state.setPreference);
  const localProfile = useAppStore((state) => state.profile);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  const accountName =
    membership?.profile?.fullName ??
    (auth.status === "signed-out" ? localProfile.displayName : undefined);
  const accountPhone =
    membership?.profile?.phone ?? (auth.status === "signed-out" ? localProfile.phone : undefined);
  const nationalPhone = accountPhone ? getIndianNationalPhoneNumber(accountPhone) : "";
  const roleKey = membership?.role ? `role.${membership.role.toLowerCase()}` : undefined;

  async function signOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await auth.logout();
      router.replace("/");
    } catch {
      setSignOutError(t("msg.signOutFailed"));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <PaperBackground>
      {showBack ? <TopAppBar title={t("title.settings")} onBack={() => router.back()} /> : null}
      <View style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <Card style={styles.accountCard}>
            <Text variant="labelMd">{t("title.accountDetails")}</Text>
            {accountName ? (
              <>
                <Text variant="headlineMd">{accountName}</Text>
                {accountPhone ? (
                  <Text variant="bodyMd" tone="muted">
                    {nationalPhone ? `+91 ${nationalPhone}` : accountPhone}
                  </Text>
                ) : null}
                {roleKey ? <Badge label={t(roleKey)} pillTone="atmospheric" /> : null}
              </>
            ) : (
              <Text variant="bodyMd" tone="muted">
                {auth.status === "signed-in"
                  ? t("msg.accountDetailsUnavailable")
                  : t("msg.signInToSeeAccountDetails")}
              </Text>
            )}
            {membership?.profile ? (
              <ButtonText
                label={t("title.editProfile")}
                icon="user"
                onPress={() => router.push("/account/edit")}
              />
            ) : null}
          </Card>

          <View style={styles.appearanceRow}>
            <View style={styles.appearanceCopy}>
              <Text variant="labelMd">{t("title.appearance")}</Text>
              <Text variant="bodyMd" tone="muted">
                {t(isDark ? "label.appearanceDark" : "label.appearanceLight")}
              </Text>
            </View>
            <Switch
              testID="appearance-toggle"
              accessibilityLabel={t("title.appearance")}
              value={isDark}
              onValueChange={(dark) => setPreference(dark ? "dark" : "light")}
              trackColor={{ false: color.border, true: color.primaryStrong }}
              thumbColor={color.surface}
              ios_backgroundColor={color.border}
            />
          </View>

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

        {auth.status === "signed-in" ? (
          <View style={styles.footer}>
            {signOutError ? <NoticeBanner variant="error" message={signOutError} /> : null}
            <ButtonSecondary
              label={t("btn.signOut")}
              loading={signingOut}
              onPress={() => void signOut()}
            />
          </View>
        ) : (
          <View style={styles.footer}>
            <ButtonPrimary label={t("btn.signIn")} onPress={() => router.replace("/")} />
          </View>
        )}
      </View>
    </PaperBackground>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: space.gutter,
      gap: space.sm,
      paddingBottom: space.md,
    },
    accountCard: {
      gap: space.sm,
    },
    appearanceRow: {
      minHeight: 72,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.md,
      paddingHorizontal: space.cardPadding,
      paddingVertical: space.sm,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: color.border,
      backgroundColor: color.surfaceAlt,
    },
    appearanceCopy: {
      flex: 1,
      gap: space.xs,
    },
    footer: {
      gap: space.sm,
      paddingHorizontal: space.gutter,
      paddingTop: space.sm,
      paddingBottom: space.md,
    },
  });
