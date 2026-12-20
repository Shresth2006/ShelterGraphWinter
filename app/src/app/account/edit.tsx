import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { z } from "zod";
import { ApiClientError } from "@/api/client";
import { ButtonPrimary } from "@/components/ui/Button";
import { IndianPhoneField, TextField } from "@/components/ui/Inputs";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useMembership } from "@/auth/MembershipProvider";
import { getIndianNationalPhoneNumber, toIndianE164 } from "@/lib/phone";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export const profileEditSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  phone: z.union([z.literal(""), z.string().regex(/^\d{10}$/)]).optional(),
});

export default function EditProfileScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const { membership, saveProfile } = useMembership();
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);

  const [displayName, setDisplayName] = useState(
    membership?.profile?.fullName ?? profile.displayName ?? "",
  );
  const [phone, setPhone] = useState(
    getIndianNationalPhoneNumber(membership?.profile?.phone ?? profile.phone),
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSave = async () => {
    if (membership) {
      const normalizedPhone = toIndianE164(phone);
      if (displayName.trim().length < 2 || !normalizedPhone) {
        setError(t("msg.invalidProfile"));
        return;
      }
      setBusy(true);
      setError("");
      try {
        await saveProfile({ fullName: displayName.trim(), phone: normalizedPhone });
        router.back();
      } catch (saveError) {
        setError(
          saveError instanceof ApiClientError && saveError.status === 404
            ? t("msg.profileServiceUnavailable")
            : t("msg.profileSaveFailed"),
        );
      } finally {
        setBusy(false);
      }
      return;
    }
    const parsed = profileEditSchema.safeParse({ displayName, phone });
    if (!parsed.success) {
      setError(t("msg.unexpectedError"));
      return;
    }
    setError("");
    updateProfile({
      displayName: parsed.data.displayName,
      phone: parsed.data.phone ? toIndianE164(parsed.data.phone) : undefined,
    });
    router.back();
  };

  return (
    <PaperBackground>
      <TopAppBar title={t("title.editProfile")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <NoticeBanner
          variant="info"
          message={t(membership ? "legal.profilePrivacy" : "msg.savedPhoneOnly")}
        />
        <TextField
          label={t("label.displayName")}
          value={displayName}
          onChangeText={setDisplayName}
        />
        <IndianPhoneField
          label={t("label.phoneNumber")}
          value={phone}
          onChangeText={setPhone}
          placeholder={t("hint.phoneTenDigits")}
          testID="edit-profile-phone"
        />
        {error ? <NoticeBanner variant="error" message={error} /> : null}
        <ButtonPrimary label={t("btn.save")} loading={busy} onPress={handleSave} />
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.gutter,
    gap: space.md,
  },
});
