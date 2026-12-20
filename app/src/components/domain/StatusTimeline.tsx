import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, type WinterIconName } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { REQUEST_STEPS, type RequestLifecycleStatus } from "@/lib/stateMachines";
import { getElevationStyle, radius, space } from "@/theme/tokens";

const STEP_COPY: Record<
  Exclude<RequestLifecycleStatus, "CANCELLED">,
  { labelKey: string; icon: WinterIconName }
> = {
  PENDING_VERIFICATION: { labelKey: "label.statusWaiting", icon: "hourglass" },
  VERIFIED: { labelKey: "label.statusVerified", icon: "check-circle" },
  RESERVED: { labelKey: "label.statusReserved", icon: "home-2" },
  PICKED_UP: { labelKey: "label.statusPickedUp", icon: "bus" },
  ADMITTED: { labelKey: "label.statusAdmitted", icon: "shield-check" },
};

export interface StatusTimelineProps {
  currentStatus: RequestLifecycleStatus;
  selfTravel?: boolean;
  timestamps?: Partial<Record<RequestLifecycleStatus, string>>;
  testID?: string;
}

export function StatusTimeline({
  currentStatus,
  selfTravel = false,
  testID,
}: StatusTimelineProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const isCancelled = currentStatus === "CANCELLED";
  const currentIdx = isCancelled ? -1 : REQUEST_STEPS.indexOf(currentStatus);

  const visibleCurrentLabel = isCancelled
    ? t("label.statusCancelled")
    : t(STEP_COPY[currentStatus]?.labelKey ?? "label.statusWaiting");

  return (
    <View
      testID={testID}
      accessibilityRole="list"
      style={[styles.container, getElevationStyle("card")]}
    >
      <View style={styles.dotsRow}>
        {REQUEST_STEPS.map((step, index) => {
          const isSkipped = selfTravel && step === "PICKED_UP";
          const isCurrent = !isCancelled && step === currentStatus;
          const isCompleted = !isSkipped && !isCancelled && currentIdx > index;
          const meta = STEP_COPY[step];

          return (
            <View key={step} style={styles.stepSlot}>
              {index > 0 ? (
                <View
                  style={[
                    styles.connector,
                    isCompleted || isCurrent ? styles.connectorDone : undefined,
                  ]}
                />
              ) : null}
              <View
                accessible
                accessibilityLabel={`${t(meta.labelKey)}`}
                style={[
                  styles.dot,
                  isCurrent
                    ? [styles.dotCurrent, getElevationStyle("ring")]
                    : isCompleted
                      ? styles.dotCompleted
                      : isSkipped
                        ? styles.dotSkipped
                        : styles.dotUpcoming,
                ]}
              >
                <Icon
                  name={isSkipped ? "minus" : isCompleted ? "check" : meta.icon}
                  size={isCurrent ? 18 : 15}
                  colorToken={
                    isCurrent ? "onPrimary" : isCompleted ? "positiveInk" : "onSurfaceMuted"
                  }
                />
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.currentLabelRow}>
        <Text variant="labelMd" tone="primary">
          {visibleCurrentLabel}
        </Text>
        {selfTravel ? (
          <Text variant="captionItalic" tone="muted">
            {t("label.selfTravel")}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    container: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.lg,
      gap: space.md,
    },
    dotsRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    stepSlot: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
    },
    connector: {
      position: "absolute",
      left: "-50%",
      right: "50%",
      height: 0,
      borderTopWidth: 2,
      borderColor: color.inkFaint,
      borderStyle: "dashed",
      zIndex: 0,
    },
    connectorDone: {
      borderColor: color.primary,
    },
    dot: {
      width: 30,
      height: 30,
      borderRadius: radius.full,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1,
    },
    dotCurrent: {
      backgroundColor: color.primary,
      width: 36,
      height: 36,
    },
    dotCompleted: {
      backgroundColor: color.tintPositive,
    },
    dotSkipped: {
      backgroundColor: color.tintNeutral,
    },
    dotUpcoming: {
      backgroundColor: color.surfaceAlt,
      borderWidth: 1.5,
      borderColor: color.inkFaint,
    },
    currentLabelRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.sm,
    },
  });
