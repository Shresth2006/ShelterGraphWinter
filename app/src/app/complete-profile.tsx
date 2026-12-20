import { useState } from "react";
import { ScrollView } from "react-native";
import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useMembership } from "@/auth/MembershipProvider";
import { useAuth } from "@/auth/AuthProvider";
import { roleHome } from "@/auth/roleRouting";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { TextField } from "@/components/ui/Inputs";
import { ButtonPrimary, ButtonText } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { space } from "@/theme/tokens";
import { Text } from "@/components/ui/Text";

const KEYBOARD_TAPS = "handled";
const PHONE_EXAMPLE = "+91 9876543210";
const NAME_AUTOCOMPLETE = "name";
const PHONE_AUTOCOMPLETE = "tel";

export default function CompleteProfile() {
  const { t } = useTranslation();
  const { membership, saveProfile } = useMembership();
  const auth = useAuth();
  const [fullName, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const home = roleHome(membership?.role);
  if (membership?.profile && home) return <Redirect href={home} />;
  async function save() {
    const normalizedPhone = phone.replace(/[\s()-]/g, "");
    if (fullName.trim().length < 2 || !/^\+[1-9][0-9]{7,14}$/.test(normalizedPhone)) {
      setError(t("msg.invalidProfile"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await saveProfile({ fullName: fullName.trim(), phone: normalizedPhone });
    } catch {
      setError(t("msg.profileSaveFailed"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <PaperBackground>
      <TopAppBar title={t("title.app")} />
      <ScrollView
        keyboardShouldPersistTaps={KEYBOARD_TAPS}
        contentContainerStyle={{ padding: space.md, gap: space.md }}
      >
        <NoticeBanner variant="disclaimer" message={t("msg.disclaimerSlim")} />
        <Text variant="displayMd">{t("title.completeProfile")}</Text>
        <Text tone="muted">{t("legal.profilePrivacy")}</Text>
        <TextField
          label={t("label.fullName")}
          value={fullName}
          onChangeText={setName}
          autoComplete={NAME_AUTOCOMPLETE}
        />
        <TextField
          label={t("label.internationalPhone")}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder={PHONE_EXAMPLE}
          autoComplete={PHONE_AUTOCOMPLETE}
        />
        {error ? <NoticeBanner variant="error" message={error} /> : null}
        <ButtonPrimary
          label={t("btn.profileContinue")}
          loading={busy}
          onPress={() => void save()}
        />
        <ButtonText label={t("btn.signOut")} onPress={() => void auth.logout()} />
      </ScrollView>
    </PaperBackground>
  );
}
