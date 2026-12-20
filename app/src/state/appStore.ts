import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface AlertArea {
  id: string;
  name: string;
  radiusKm: number;
  severity: "info" | "warning" | "critical";
}

export interface ConsentRecord {
  id: string;
  requestId: string;
  timestamp: string;
}

export interface NotifPrefs {
  requestUpdates: boolean;
  assignmentUpdates: boolean;
  coldWave: boolean;
  closures: boolean;
  quietHours: { on: boolean; from: string; to: string };
}

export interface DisplayPrefs {
  language: "en" | "hi";
  largerText: boolean;
  reduceMotion: boolean;
  dataSaver: boolean;
  notif: NotifPrefs;
}

export interface LocalProfile {
  displayName?: string;
  phone?: string;
  washId?: string;
  needs: string[];
  emergencyContact?: { name: string; phone: string };
}

export interface AppState {
  hydrated: boolean;
  hasSeenIntro: boolean;
  guestMode: boolean;
  onboarding: { complete: boolean; step: string; skipped: string[] };
  prefs: DisplayPrefs;
  profile: LocalProfile;
  contactsByUser: Record<string, { fullName: string; phone: string }>;
  savedShelterIds: string[];
  requestHistoryIds: string[];
  consentHistory: ConsentRecord[];
  alertAreas: AlertArea[];
  readAlertIds: string[];

  setHydrated: (value: boolean) => void;
  setHasSeenIntro: (value: boolean) => void;
  setGuestMode: (value: boolean) => void;
  setOnboardingStep: (step: string) => void;
  skipOnboardingStep: (step: string) => void;
  completeOnboarding: () => void;
  updatePrefs: (patch: Partial<DisplayPrefs>) => void;
  updateNotifPrefs: (patch: Partial<NotifPrefs>) => void;
  updateProfile: (patch: Partial<LocalProfile>) => void;
  setUserContact: (userId: string, contact: { fullName: string; phone: string }) => void;
  toggleSavedShelter: (shelterId: string) => void;
  addRequestHistoryId: (requestId: string) => void;
  addConsentRecord: (requestId: string) => void;
  addAlertArea: (area: AlertArea) => void;
  removeAlertArea: (id: string) => void;
  markAlertRead: (id: string) => void;
  reset: (scope: "session" | "all") => void;
}

export const INITIAL_PREFS: DisplayPrefs = {
  language: "en",
  largerText: false,
  reduceMotion: false,
  dataSaver: false,
  notif: {
    requestUpdates: true,
    assignmentUpdates: true,
    coldWave: true,
    closures: true,
    quietHours: { on: false, from: "22:00", to: "07:00" },
  },
};

const DEFAULT_STATE = {
  hasSeenIntro: false,
  guestMode: false,
  onboarding: { complete: false, step: "language", skipped: [] as string[] },
  prefs: INITIAL_PREFS,
  profile: { needs: [] as string[] } as LocalProfile,
  contactsByUser: {} as Record<string, { fullName: string; phone: string }>,
  savedShelterIds: [] as string[],
  requestHistoryIds: [] as string[],
  consentHistory: [] as ConsentRecord[],
  alertAreas: [
    {
      id: "area-central",
      name: "Central Delhi",
      radiusKm: 3,
      severity: "warning" as const,
    },
  ] as AlertArea[],
  readAlertIds: [] as string[],
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      hydrated: false,
      ...DEFAULT_STATE,

      setHydrated: (hydrated) => set({ hydrated }),
      setHasSeenIntro: (hasSeenIntro) => set({ hasSeenIntro }),
      setGuestMode: (guestMode) => set({ guestMode }),
      setOnboardingStep: (step) => set((s) => ({ onboarding: { ...s.onboarding, step } })),
      skipOnboardingStep: (step) =>
        set((s) => ({
          onboarding: {
            ...s.onboarding,
            skipped: s.onboarding.skipped.includes(step)
              ? s.onboarding.skipped
              : [...s.onboarding.skipped, step],
          },
        })),
      completeOnboarding: () =>
        set((s) => ({ onboarding: { ...s.onboarding, complete: true, step: "done" } })),
      updatePrefs: (patch) => set((s) => ({ prefs: { ...s.prefs, ...patch } })),
      updateNotifPrefs: (patch) =>
        set((s) => ({ prefs: { ...s.prefs, notif: { ...s.prefs.notif, ...patch } } })),
      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      setUserContact: (userId, contact) =>
        set((s) => ({ contactsByUser: { ...s.contactsByUser, [userId]: contact } })),
      toggleSavedShelter: (shelterId) =>
        set((s) => ({
          savedShelterIds: s.savedShelterIds.includes(shelterId)
            ? s.savedShelterIds.filter((id) => id !== shelterId)
            : [...s.savedShelterIds, shelterId],
        })),
      addRequestHistoryId: (requestId) =>
        set((s) => ({
          requestHistoryIds: s.requestHistoryIds.includes(requestId)
            ? s.requestHistoryIds
            : [requestId, ...s.requestHistoryIds].slice(0, 50),
        })),
      addConsentRecord: (requestId) =>
        set((s) => ({
          consentHistory: [
            {
              id: `c-${Date.now()}`,
              requestId,
              timestamp: new Date().toISOString(),
            },
            ...s.consentHistory,
          ].slice(0, 50),
        })),
      addAlertArea: (area) =>
        set((s) => ({
          alertAreas: [...s.alertAreas, area],
        })),
      removeAlertArea: (id) =>
        set((s) => ({
          alertAreas: s.alertAreas.filter((a) => a.id !== id),
        })),
      markAlertRead: (id) =>
        set((s) => ({
          readAlertIds: s.readAlertIds.includes(id) ? s.readAlertIds : [...s.readAlertIds, id],
        })),
      reset: (scope) =>
        set((s) => {
          if (scope === "session") {
            return {
              guestMode: false,
            };
          }
          return {
            ...DEFAULT_STATE,
            prefs: {
              ...INITIAL_PREFS,
              language: s.prefs.language,
            },
          };
        }),
    }),
    {
      name: "winterlink.app.v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        hasSeenIntro: state.hasSeenIntro,
        guestMode: state.guestMode,
        onboarding: state.onboarding,
        prefs: state.prefs,
        profile: state.profile,
        contactsByUser: state.contactsByUser,
        savedShelterIds: state.savedShelterIds,
        requestHistoryIds: state.requestHistoryIds,
        consentHistory: state.consentHistory,
        alertAreas: state.alertAreas,
        readAlertIds: state.readAlertIds,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
