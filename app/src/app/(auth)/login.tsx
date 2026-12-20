import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/auth/AuthProvider";
import { roleHome } from "@/auth/roleRouting";
import { Badge } from "@/components/ui/Badges";
import { ButtonPrimary, ButtonText } from "@/components/ui/Button";
import { Card } from "@/components/ui/ListRow";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { useDevScenarioStore } from "@/state/stores";
import { space } from "@/theme/tokens";

export default function LoginScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const auth = useAuth();
  const scenario = useDevScenarioStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = async () => {
    setError("");
    if (scenario.useMocks && !auth.configured) {
      const target = roleHome(scenario.activeRole);
      if (target) router.replace(target);
      return;
    }
    if (!auth.configured) {
      setError(t("hint.connectCognito"));
      return;
    }
    setBusy(true);
    try {
      await auth.login();
      router.replace("/");
    } catch {
      setError(t("msg.loginFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <PaperBackground>
      <TopAppBar title={t("title.signIn")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Badge
            label={scenario.useMocks ? t("label.demoData") : t("label.liveApi")}
            pillTone="atmospheric"
          />
          <Text variant="displayMd">{t("title.signInSecurely")}</Text>
          <Text variant="bodyMd" tone="muted">
            {t("msg.loginBody")}
          </Text>
          {error ? <NoticeBanner variant="error" message={error} /> : null}
          <ButtonPrimary
            label={busy ? t("btn.working") : t("btn.continue")}
            loading={busy}
            onPress={() => void handleContinue()}
          />
          <ButtonText
            label={t("btn.forgotPassword")}
            onPress={() => router.push("/(auth)/request-access")}
          />
        </Card>
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.gutter,
    gap: space.md,
  },
  card: {
    gap: space.md,
    alignItems: "flex-start",
  },
});
