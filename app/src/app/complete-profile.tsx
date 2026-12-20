import { useState } from "react";
import { ScrollView } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useMembership } from "@/auth/MembershipProvider";
import { useAuth } from "@/auth/AuthProvider";
import { roleHome } from "@/auth/roleRouting";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { IndianPhoneField, TextField } from "@/components/ui/Inputs";
import { ButtonPrimary, ButtonText } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { space } from "@/theme/tokens";
import { Text } from "@/components/ui/Text";
import { ApiClientError } from "@/api/client";
import { toIndianE164 } from "@/lib/phone";

const KEYBOARD_TAPS = "handled";
const NAME_AUTOCOMPLETE = "name";

export default function CompleteProfile() {
  const { t } = useTranslation();
  const router = useRouter();
  const { membership, saveProfile } = useMembership();
  const auth = useAuth();
  const [fullName, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const home = roleHome(membership?.role);
  if (membership?.profile && home) return <Redirect href={home} />;

  async function save() {
    const normalizedPhone = toIndianE164(phone);
    if (fullName.trim().length < 2 || !normalizedPhone) {
      setError(t("msg.invalidProfile"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await saveProfile({ fullName: fullName.trim(), phone: normalizedPhone });
    } catch (saveError) {
      setError(
        saveError instanceof ApiClientError && saveError.status === 404
          ? t("msg.profileServiceUnavailable")
          : t("msg.profileSaveFailed"),
      );
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setError("");
    try {
      await auth.logout();
      router.replace("/");
    } catch {
      setError(t("msg.signOutFailed"));
    }
  }

  return (
    <PaperBackground>
      <TopAppBar title={t("title.app")} />
      <ScrollView
        keyboardShouldPersistTaps={KEYBOARD_TAPS}
        contentContainerStyle={{ padding: space.md, gap: space.md }}
      >
        <Text variant="displayMd">{t("title.completeProfile")}</Text>
        <Text tone="muted">{t("legal.profilePrivacy")}</Text>
        <TextField
          label={t("label.fullName")}
          value={fullName}
          onChangeText={setName}
          autoComplete={NAME_AUTOCOMPLETE}
        />
        <IndianPhoneField
          label={t("label.phoneNumber")}
          value={phone}
          onChangeText={setPhone}
          placeholder={t("hint.phoneTenDigits")}
          testID="complete-profile-phone"
        />
        {error ? <NoticeBanner variant="error" message={error} /> : null}
        <ButtonPrimary
          label={t("btn.profileContinue")}
          loading={busy}
          onPress={() => void save()}
        />
        <ButtonText label={t("btn.signOut")} onPress={() => void signOut()} />
      </ScrollView>
    </PaperBackground>
  );
}
