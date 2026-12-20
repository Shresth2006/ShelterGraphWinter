import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import i18n from "@/i18n";
import { apiClient } from "../api/client";
import type { Membership, UserProfile } from "../api/client";
import { useAuth } from "./AuthProvider";
import { useAppStore } from "@/state/appStore";

const MembershipContext = createContext<{
  membership?: Membership;
  unavailable: boolean;
  saveProfile(profile: UserProfile): Promise<void>;
}>({
  saveProfile: async () => {
    throw new Error(i18n.t("msg.sessionExpired"));
  },
  unavailable: false,
});

export function MembershipProvider({
  children,
  enabled,
}: {
  children: ReactNode;
  enabled: boolean;
}) {
  const { accessToken } = useAuth();
  const [result, setResult] = useState<{ membership?: Membership; unavailable: boolean }>({
    unavailable: false,
  });
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    accessToken()
      .then((token) => {
        if (!token) throw new Error(i18n.t("msg.sessionExpired"));
        return apiClient.getMembership(token);
      })
      .then((membership) => {
        if (current) setResult({ membership, unavailable: false });
      })
      .catch(() => {
        if (current) setResult({ unavailable: true });
      });
    return () => {
      current = false;
    };
  }, [accessToken, enabled]);
  // Name and phone are kept on this device only, per signed-in user; never sent to the backend.
  const userId = result.membership?.id;
  const localContact = useAppStore((state) => (userId ? state.contactsByUser[userId] : undefined));
  const setUserContact = useAppStore((state) => state.setUserContact);
  const membership = useMemo<Membership | undefined>(() => {
    if (!result.membership) return undefined;
    if (result.membership.profile || !localContact) return result.membership;
    return { ...result.membership, profile: localContact };
  }, [result.membership, localContact]);
  async function saveProfile(profile: UserProfile) {
    if (!userId) throw new Error(i18n.t("msg.sessionExpired"));
    setUserContact(userId, { fullName: profile.fullName, phone: profile.phone });
  }
  return (
    <MembershipContext.Provider value={{ ...result, membership, saveProfile }}>
      {children}
    </MembershipContext.Provider>
  );
}

export function useMembership() {
  return useContext(MembershipContext);
}
