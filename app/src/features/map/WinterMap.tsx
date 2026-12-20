import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { ButtonSecondary } from "@/components/ui/Button";
import { DashedDivider } from "@/components/ui/HairlineGrid";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import type { WinterMapProps } from "./WinterMap.types";

export type { WinterMapProps };

/**
 * Platform-neutral WinterMap fallback (used in Node/SSR tests and fallback states).
 * Never imports native or web map runtimes.
 */
export function WinterMap({
  center,
  onFallbackToList,
  onMapPress,
  onStatus,
  attribution,
  style,
  testID,
}: WinterMapProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();

  return (
    <View
      testID={testID ?? "map-container"}
      style={[styles.container, getElevationStyle("cardSoft"), style]}
    >
      <NoticeBanner
        variant="info"
        message={t("msg.mapLoadError")}
        actionLabel={onStatus ? t("btn.retry") : undefined}
        onAction={onStatus ? () => onStatus("loading") : undefined}
      />
      <View style={styles.centerBox}>
        <Text variant="dataSm" tone="muted">
          {`${center.lat.toFixed(4)}, ${center.lng.toFixed(4)}`}
        </Text>
        {onMapPress ? (
          <ButtonSecondary
            label={t("btn.usePin")}
            icon="map-point"
            fullWidth={false}
            onPress={() => onMapPress(center)}
          />
        ) : null}
        {onFallbackToList ? (
          <ButtonSecondary
            label={t("btn.openList")}
            icon="list"
            fullWidth={false}
            onPress={onFallbackToList}
          />
        ) : null}
      </View>
      {attribution ? (
        <>
          <DashedDivider />
          <View style={styles.attributionBar}>
            <Text variant="captionItalic" tone="muted" numberOfLines={1}>
              {attribution}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      minHeight: 200,
      backgroundColor: color.surfaceAlt2,
      borderRadius: radius.lg,
      overflow: "hidden",
      justifyContent: "space-between",
    },
    centerBox: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: space.md,
      gap: space.sm,
    },
    attributionBar: {
      backgroundColor: color.surfaceAlt,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
    },
  });
