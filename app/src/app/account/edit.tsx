import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { z } from "zod";
import { ButtonPrimary } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Inputs";
import { TopAppBar } from "@/components/ui/NavigationChrome";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { useMembership } from "@/auth/MembershipProvider";
import { useAppStore } from "@/state/appStore";
import { space } from "@/theme/tokens";

export const profileEditSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  phone: z.string().trim().max(20).optional(),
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
  const [phone, setPhone] = useState(membership?.profile?.phone ?? profile.phone ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSave = async () => {
    if (membership) {
      setBusy(true);
      setError("");
      try {
        await saveProfile({ fullName: displayName.trim(), phone: phone.replace(/[\s()-]/g, "") });
        router.back();
      } catch {
        setError(t("msg.profileSaveFailed"));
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
      phone: parsed.data.phone || undefined,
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
          error={error || undefined}
        />
        <TextField
          label={t(membership ? "label.internationalPhone" : "label.phone")}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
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
