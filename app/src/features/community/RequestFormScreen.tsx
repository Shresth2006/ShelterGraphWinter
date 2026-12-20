import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import type { CreateRequestInput } from "@/api/client";
import { describeAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import {
  ButtonPrimary,
  ButtonSecondary,
  ButtonText,
  ScreenRedGuardProvider,
} from "@/components/ui/Button";
import { Icon, type WinterIconName } from "@/components/ui/Icon";
import { Stepper, ToggleStrip } from "@/components/ui/Inputs";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { WatercolorWash } from "@/components/ui/WatercolorWash";
import { prepareRequestLocation } from "@/location/consent";
import { queryKeys } from "@/state/queryClient";
import { useCurrentRequestStore, useRequestDraftStore, type RequirementKey } from "@/state/stores";
import { useApiMutation } from "@/state/useApiMutation";
import { useOnlineFocusWiring } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { LocationStepPanel } from "./LocationConfirmScreen";

type WizardStep = 1 | 2 | 3 | 4;

const REQUIREMENT_TILES: {
  key: RequirementKey;
  labelKey: string;
  icon: WinterIconName;
}[] = [
  { key: "family", labelKey: "label.family", icon: "users-group-rounded" },
  { key: "elderly", labelKey: "label.accessible", icon: "accessibility" },
  { key: "medical", labelKey: "label.medical", icon: "medical-kit" },
  { key: "women", labelKey: "label.women", icon: "women" },
];

export function RequestFormScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();
  const { isOnline } = useOnlineFocusWiring();
  const draft = useRequestDraftStore();
  const setCurrentRequestId = useCurrentRequestStore((s) => s.setRequestId);
  const [step, setStep] = useState<WizardStep>(1);
  const [sentId, setSentId] = useState<string | null>(null);

  const idempotencyKey = draft.ensureIdempotencyKey();

  const submitMutation = useApiMutation({
    fixedIdempotencyKey: idempotencyKey,
    mutationFn: (payload: CreateRequestInput, ctx) => appTransport.createRequest(payload, ctx),
    invalidateKeys: [queryKeys.shelters.all],
    onSuccess: async (created) => {
      await setCurrentRequestId(created.id);
      draft.discard();
      setSentId(created.id);
    },
  });

  const toggleRequirement = (req: RequirementKey) => {
    if (draft.requirements.includes(req)) {
      draft.setRequirements(draft.requirements.filter((item) => item !== req));
    } else {
      draft.setRequirements([...draft.requirements, req]);
    }
  };

  const handleSubmit = () => {
    const loc = useRequestDraftStore.getState().location;
    const consentAt = useRequestDraftStore.getState().consentAt;
    if (!loc || !consentAt) return;

    const preparedLoc = prepareRequestLocation(
      draft.source,
      {
        coordinates: { lat: loc.lat, lng: loc.lng },
        capturedAt: loc.capturedAt,
        accuracyMeters: loc.accuracyMeters,
      },
      consentAt,
    );

    const payload: CreateRequestInput =
      draft.source === "SELF"
        ? {
            source: "SELF",
            groupSize: draft.groupSize,
            requirements: draft.requirements,
            coarseCoordinates: preparedLoc.coarseCoordinates,
            transportPreference: draft.selfTravel ? "SELF_TRAVEL" : "ASSISTED",
            ...(preparedLoc.pickup
              ? { pickup: { ...preparedLoc.pickup, shareContact: true } }
              : {}),
          }
        : {
            source: "COMMUNITY",
            groupSize: draft.groupSize,
            requirements: draft.requirements,
            coarseCoordinates: preparedLoc.coarseCoordinates,
          };

    submitMutation.mutate(payload);
  };

  if (sentId) {
    return (
      <ScreenRedGuardProvider>
        <PaperBackground>
          <View style={styles.successRoot}>
            <View style={[styles.successCard, getElevationStyle("card")]}>
              <WatercolorWash variant="sage" size={76}>
                <Icon name="check-circle" size={34} colorToken="surface" />
              </WatercolorWash>
              <Text variant="displayMd" align="center">
                {t("title.requestSent")}
              </Text>
              <Text variant="bodyMd" tone="muted" align="center">
                {t("msg.requestSent")}
              </Text>
            </View>
            <ButtonPrimary
              label={t("btn.checkStatus")}
              icon="checklist-minimalistic"
              onPress={() => {
                setSentId(null);
                router.replace("/community/my-status");
              }}
            />
          </View>
        </PaperBackground>
      </ScreenRedGuardProvider>
    );
  }

  const errorUi = submitMutation.appError ? describeAppError(submitMutation.appError) : null;
  const peopleText = t("label.people", { count: draft.groupSize });
  const whoText = draft.source === "SELF" ? t("label.me") : t("label.someoneElse");
  const locText = draft.source === "SELF" ? t("label.pinReady") : t("label.approximate");

  return (
    <ScreenRedGuardProvider>
      <PaperBackground>
        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          <View style={styles.dotsBar} accessibilityLabel={`${step} / 4`}>
            {[1, 2, 3, 4].map((n) => (
              <View
                key={n}
                style={[
                  styles.dotItem,
                  n === step ? styles.dotActive : n < step ? styles.dotDone : undefined,
                ]}
              >
                <Text
                  variant="dataSm"
                  tone={n === step ? "inverse" : n < step ? "success" : "muted"}
                >
                  {String(n)}
                </Text>
              </View>
            ))}
          </View>

          {step === 1 ? (
            <View style={styles.section}>
              <Text variant="displayMd">{t("title.whoNeedsHelp")}</Text>
              <View style={styles.tileGrid} testID={TEST_IDS.requestSourceStrip}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: draft.source === "SELF" }}
                  onPress={() => draft.setSource("SELF")}
                  style={[
                    styles.bigTile,
                    getElevationStyle("card"),
                    draft.source === "SELF" ? styles.bigTileActive : undefined,
                  ]}
                >
                  <Icon
                    name="user"
                    size={28}
                    colorToken={draft.source === "SELF" ? "onPrimary" : "primaryStrong"}
                  />
                  <Text variant="headlineMd" tone={draft.source === "SELF" ? "inverse" : "default"}>
                    {t("label.me")}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: draft.source === "COMMUNITY" }}
                  onPress={() => draft.setSource("COMMUNITY")}
                  style={[
                    styles.bigTile,
                    getElevationStyle("card"),
                    draft.source === "COMMUNITY" ? styles.bigTileActive : undefined,
                  ]}
                >
                  <Icon
                    name="eye"
                    size={28}
                    colorToken={draft.source === "COMMUNITY" ? "onPrimary" : "primaryStrong"}
                  />
                  <Text
                    variant="headlineMd"
                    tone={draft.source === "COMMUNITY" ? "inverse" : "default"}
                  >
                    {t("label.someoneElse")}
                  </Text>
                </Pressable>
              </View>

              <ButtonPrimary
                testID={TEST_IDS.requestContinueBtn}
                label={t("btn.next")}
                icon="alt-arrow-right"
                onPress={() => setStep(2)}
              />
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.section}>
              <Text variant="displayMd">{t("title.howManyPeople")}</Text>
              <Stepper
                testID={TEST_IDS.requestGroupStepper}
                minusTestID={TEST_IDS.requestGroupMinus}
                plusTestID={TEST_IDS.requestGroupPlus}
                value={draft.groupSize}
                min={1}
                max={20}
                onChange={draft.setGroupSize}
              />
              <ButtonPrimary
                label={t("btn.next")}
                icon="alt-arrow-right"
                onPress={() => setStep(3)}
              />
              <ButtonSecondary
                label={t("btn.back")}
                icon="alt-arrow-left"
                onPress={() => setStep(1)}
              />
            </View>
          ) : null}

          {step === 3 ? (
            <View style={styles.section}>
              <Text variant="displayMd">{t("title.anySpecialNeeds")}</Text>
              <Text variant="captionItalic" tone="muted">
                {t("hint.optionalNeeds")}
              </Text>

              <View style={styles.tileGrid}>
                {REQUIREMENT_TILES.map((tile) => {
                  const selected = draft.requirements.includes(tile.key);
                  return (
                    <Pressable
                      key={tile.key}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      onPress={() => toggleRequirement(tile.key)}
                      style={[
                        styles.needTile,
                        getElevationStyle("card"),
                        selected ? styles.bigTileActive : undefined,
                      ]}
                    >
                      <Icon
                        name={tile.icon}
                        size={24}
                        colorToken={selected ? "onPrimary" : "primaryStrong"}
                      />
                      <Text variant="labelMd" tone={selected ? "inverse" : "default"}>
                        {t(tile.labelKey)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {draft.source === "SELF" ? (
                <ToggleStrip
                  testID={TEST_IDS.requestSelfTravelToggle}
                  label={t("label.selfTravel")}
                  value={draft.selfTravel}
                  onChange={draft.setSelfTravel}
                />
              ) : null}

              <ButtonPrimary
                label={t("btn.next")}
                icon="alt-arrow-right"
                onPress={() => setStep(4)}
              />
              <View style={styles.rowBtns}>
                <ButtonText label={t("btn.back")} onPress={() => setStep(2)} />
                <ButtonText
                  label={t("btn.skip")}
                  onPress={() => {
                    draft.setRequirements([]);
                    setStep(4);
                  }}
                />
              </View>
            </View>
          ) : null}

          {step === 4 ? (
            <View style={styles.section}>
              <Text variant="displayMd">{t("title.shareLocation")}</Text>

              <View style={styles.summaryCard}>
                <Text variant="bodyMd">
                  {whoText} · {peopleText} · {locText}
                </Text>
              </View>

              {errorUi ? (
                <NoticeBanner
                  variant="error"
                  message={errorUi.message}
                  refId={submitMutation.appError?.requestId}
                />
              ) : !isOnline ? (
                <NoticeBanner variant="offline" message={t("msg.offlineDisabled")} />
              ) : null}

              <LocationStepPanel
                primaryLabel={t("btn.sendRequest")}
                primaryTestID={TEST_IDS.reviewSubmitBtn}
                primaryLoading={submitMutation.isPending}
                onPrimaryConfirmed={handleSubmit}
              />

              <ButtonText
                testID={TEST_IDS.requestDiscardBtn}
                label={t("btn.back")}
                onPress={() => setStep(3)}
              />
            </View>
          ) : null}
        </ScrollView>
      </PaperBackground>
    </ScreenRedGuardProvider>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: "transparent",
    },
    content: {
      padding: space.gutter,
      gap: space.md,
      paddingBottom: space.xxl,
    },
    dotsBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: space.md,
      paddingVertical: space.xs,
    },
    dotItem: {
      width: 32,
      height: 32,
      borderRadius: radius.full,
      borderWidth: 1.5,
      borderColor: color.inkFaint,
      backgroundColor: color.surfaceAlt,
      alignItems: "center",
      justifyContent: "center",
    },
    dotActive: {
      backgroundColor: color.primaryStrong,
      borderColor: color.primaryStrong,
    },
    dotDone: {
      backgroundColor: color.tintPositive,
      borderColor: color.positiveInk,
    },
    section: {
      gap: space.md,
    },
    tileGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: space.md,
    },
    bigTile: {
      flexBasis: "46%",
      flexGrow: 1,
      minHeight: 112,
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.lg,
      alignItems: "center",
      justifyContent: "center",
      gap: space.sm,
    },
    needTile: {
      flexBasis: "46%",
      flexGrow: 1,
      minHeight: 88,
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.md,
      alignItems: "center",
      justifyContent: "center",
      gap: space.xs,
    },
    bigTileActive: {
      backgroundColor: color.primaryStrong,
    },
    rowBtns: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    summaryCard: {
      backgroundColor: color.tintAtmospheric,
      borderRadius: radius.md,
      padding: space.md,
    },
    successRoot: {
      flex: 1,
      backgroundColor: "transparent",
      padding: space.gutter,
      justifyContent: "center",
      gap: space.xl,
    },
    successCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.xl,
      padding: space.xl,
      alignItems: "center",
      gap: space.md,
    },
  });
