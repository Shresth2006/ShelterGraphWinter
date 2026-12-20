import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useCallback, useEffect, useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  ButtonPrimary,
  ButtonSecondary,
  ButtonText,
  ScreenRedGuardProvider,
} from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Inputs";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { environment } from "@/config/environment";
import { WinterMap } from "@/features/map/WinterMap";
import type { MapCellItem } from "@/features/map/WinterMap.types";
import { coarsen, type LatLng } from "@/lib/geo";
import { getForegroundFix } from "@/location/foreground";
import { useDevScenarioStore, useRequestDraftStore } from "@/state/stores";
import { TEST_IDS } from "@/testing/ids";
import { getElevationStyle, radius, space } from "@/theme/tokens";

type GpsState =
  "locating" | "available" | "denied" | "disabled" | "timeout" | "unavailable" | "manual";

export interface LocationStepPanelProps {
  primaryLabel: string;
  primaryTestID: string;
  primaryLoading?: boolean;
  onPrimaryConfirmed: () => void;
}

export function LocationStepPanel({
  primaryLabel,
  primaryTestID,
  primaryLoading = false,
  onPrimaryConfirmed,
}: LocationStepPanelProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const source = useRequestDraftStore((s) => s.source);
  const draftLocation = useRequestDraftStore((s) => s.location);
  const setLocationAndConsent = useRequestDraftStore((s) => s.setLocationAndConsent);
  const gpsDeniedForced = useDevScenarioStore((s) => s.gpsDenied);

  const isReport = source === "COMMUNITY";

  const [gpsState, setGpsState] = useState<GpsState>(draftLocation ? "available" : "locating");
  const [pin, setPin] = useState<LatLng>({
    lat: draftLocation?.lat ?? environment.defaultRegion.latitude,
    lng: draftLocation?.lng ?? environment.defaultRegion.longitude,
  });
  const [accuracyMeters, setAccuracyMeters] = useState<number | undefined>(
    draftLocation?.accuracyMeters,
  );
  const [capturedAt, setCapturedAt] = useState<string>(
    () => draftLocation?.capturedAt ?? new Date().toISOString(),
  );
  const [checkedAtMs, setCheckedAtMs] = useState<number>(() => Date.now());
  const [pinSource, setPinSource] = useState<"GPS" | "MANUAL PIN">(
    draftLocation?.source ?? "MANUAL PIN",
  );
  const [consentChecked, setConsentChecked] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);

  const applyFix = useCallback(async () => {
    if (gpsDeniedForced) {
      setGpsState("denied");
      return;
    }
    const res = await getForegroundFix(6000);
    setCheckedAtMs(Date.now());
    if (res.status === "available") {
      setConsentChecked(false);
      const coords = isReport
        ? coarsen(res.fix.coordinates.lat, res.fix.coordinates.lng)
        : res.fix.coordinates;
      setPin({ lat: coords.lat, lng: coords.lng });
      setAccuracyMeters(res.fix.accuracyMeters);
      setCapturedAt(res.fix.capturedAt);
      setPinSource("GPS");
      setGpsState("available");
    } else {
      setGpsState(res.status);
    }
  }, [gpsDeniedForced, isReport]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      if (active) await applyFix();
    });
    return () => {
      active = false;
    };
  }, [applyFix]);

  const handlePinMove = (next: LatLng) => {
    setConsentChecked(false);
    const snapped = isReport ? coarsen(next.lat, next.lng) : next;
    const now = Date.now();
    setPin({ lat: snapped.lat, lng: snapped.lng });
    setPinSource("MANUAL PIN");
    setAccuracyMeters(undefined);
    setCapturedAt(new Date(now).toISOString());
    setCheckedAtMs(now);
    setGpsState("manual");
  };

  const snappedCell = useMemo(
    () => (isReport ? coarsen(pin.lat, pin.lng) : null),
    [isReport, pin.lat, pin.lng],
  );
  const coarseCells = useMemo<MapCellItem[]>(
    () =>
      snappedCell
        ? [
            {
              id: snappedCell.cellId,
              sw: { lat: snappedCell.bounds.south, lng: snappedCell.bounds.west },
              ne: { lat: snappedCell.bounds.north, lng: snappedCell.bounds.east },
              level: 1,
            },
          ]
        : [],
    [snappedCell],
  );
  const userLocProp = useMemo(
    () => (pinSource === "GPS" ? { lat: pin.lat, lng: pin.lng, accuracyMeters } : null),
    [pinSource, pin.lat, pin.lng, accuracyMeters],
  );
  const ageMinutes = Math.floor((checkedAtMs - Date.parse(capturedAt)) / 60000);
  const isStaleFix = pinSource === "GPS" && ageMinutes >= 2;
  const isLowAccuracy = pinSource === "GPS" && (accuracyMeters ?? 0) > 100;
  const gpsFailed =
    gpsState === "denied" ||
    gpsState === "disabled" ||
    gpsState === "timeout" ||
    gpsState === "unavailable";

  // Max 1 operational banner at once (Rule 3.1).
  const singleBanner = gpsFailed ? (
    <NoticeBanner
      variant="stale"
      message={gpsState === "denied" ? t("msg.gpsDenied") : t("msg.gpsUnavailable")}
      actionLabel={gpsState === "denied" ? t("btn.settings") : t("btn.retryGps")}
      onAction={() => {
        if (gpsState === "denied") {
          void Linking.openSettings();
        } else {
          setGpsState("locating");
          void applyFix();
        }
      }}
    />
  ) : isLowAccuracy ? (
    <NoticeBanner variant="info" message={t("msg.lowAccuracy")} />
  ) : isStaleFix ? (
    <NoticeBanner
      variant="stale"
      message={t("msg.staleFix")}
      actionLabel={t("btn.refresh")}
      onAction={() => {
        setGpsState("locating");
        void applyFix();
      }}
    />
  ) : null;

  const commitLocationAndContinue = () => {
    if (!consentChecked) return;
    const nowIso = new Date().toISOString();
    const finalCaptured = Date.parse(nowIso) >= Date.parse(capturedAt) ? capturedAt : nowIso;
    setLocationAndConsent(
      {
        lat: pin.lat,
        lng: pin.lng,
        accuracyMeters,
        capturedAt: finalCaptured,
        source: pinSource,
      },
      nowIso,
    );
    onPrimaryConfirmed();
  };

  return (
    <View style={styles.panel}>
      {singleBanner}

      <View style={[styles.mapBox, getElevationStyle("cardSoft")]}>
        <WinterMap
          testID="map-container"
          center={pin}
          zoom={14}
          cells={coarseCells}
          userLocation={userLocProp}
          draggablePin={pin}
          showControls={false}
          onMapPress={handlePinMove}
          onPinMoved={handlePinMove}
          onFallbackToList={() => handlePinMove(pin)}
        />
      </View>

      {gpsFailed ? (
        <ButtonSecondary
          testID={TEST_IDS.locationManualPinBtn}
          label={t("btn.chooseOnMap")}
          icon="map-point"
          onPress={() => handlePinMove(pin)}
        />
      ) : null}

      <View style={[styles.consentCard, getElevationStyle("card")]}>
        <View style={styles.consentRow}>
          <Text variant="bodyMd" style={styles.consentText}>
            {isReport ? t("msg.consentReport") : t("msg.consentSelf")}
          </Text>
          <ButtonText label={t("btn.why")} onPress={() => setWhyOpen(true)} />
        </View>

        <Checkbox
          testID={TEST_IDS.locationConsentCheckbox}
          label={t("label.iAgree")}
          checked={consentChecked}
          onChange={setConsentChecked}
        />
      </View>

      <ButtonPrimary
        testID={primaryTestID}
        label={primaryLabel}
        icon="check-circle"
        loading={primaryLoading}
        disabled={!consentChecked}
        onPress={commitLocationAndContinue}
      />

      <BottomSheet
        visible={whyOpen}
        title={t("title.whoCanSeeThis")}
        onClose={() => setWhyOpen(false)}
      >
        <Text variant="bodyMd">
          {isReport ? t("legal.locationPrivacyReport") : t("legal.locationPrivacySelf")}
        </Text>
      </BottomSheet>
    </View>
  );
}

export function LocationConfirmScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <ScreenRedGuardProvider>
      <PaperBackground>
        <ScrollView style={styles.root} contentContainerStyle={styles.scrollContent}>
          <Text variant="displayMd">{t("title.shareLocation")}</Text>
          <LocationStepPanel
            primaryLabel={t("btn.next")}
            primaryTestID={TEST_IDS.locationConfirmBtn}
            onPrimaryConfirmed={() => router.push("/community/request")}
          />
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
    scrollContent: {
      padding: space.gutter,
      gap: space.md,
      paddingBottom: space.xxl,
    },
    panel: {
      gap: space.md,
    },
    mapBox: {
      height: 220,
      borderRadius: radius.lg,
      overflow: "hidden",
    },
    consentCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.cardPadding,
      gap: space.sm,
    },
    consentRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.sm,
    },
    consentText: {
      flex: 1,
    },
  });
