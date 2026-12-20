import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useEffect, useRef, type ComponentRef, type ReactElement, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  BackHandler,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { focusForScreenReader } from "@/lib/a11y";
import { useMotion } from "@/theme/useMotion";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { ButtonPrimary, ButtonText } from "./Button";
import { DashedDivider } from "./HairlineGrid";
import { Text } from "./Text";

export type SheetSnap = "content" | "half" | "full";

export interface BottomSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  snap?: SheetSnap;
  children: ReactNode;
  testID?: string;
  confirmAction?: {
    label: string;
    onConfirm: () => void;
    loading?: boolean;
    disabled?: boolean;
    testID?: string;
    cancelLabel?: string;
  };
}

/**
 * Warm Paper v3 bottom sheet: opens without blocking transitions,
 * uses top xl corners (28px), warm inkFaint pill grabber, 40% warm ink scrim, and web-safe focus.
 */
export function BottomSheet({
  visible,
  title,
  onClose,
  snap = "content",
  children,
  testID,
  confirmAction,
}: BottomSheetProps): ReactElement | null {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const { reduceMotion } = useMotion();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const titleRef = useRef<ComponentRef<typeof View> | null>(null);

  useEffect(() => {
    if (!visible) return;
    focusForScreenReader(titleRef);
    if (Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  if (!visible) return null;

  const maxHeight =
    snap === "full" ? height * 0.9 : snap === "half" ? height * 0.55 : height * 0.78;

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? "none" : "slide"}
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("btn.close")}
          style={styles.backdrop}
          onPress={onClose}
        />
        <View
          testID={testID}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            getElevationStyle("sheet"),
            { maxHeight, paddingBottom: Math.max(insets.bottom, space.lg) },
          ]}
        >
          <View style={styles.grabberRow}>
            <View style={styles.grabber} />
          </View>
          <View
            ref={titleRef}
            accessible
            accessibilityRole="header"
            style={styles.headerRow}
            {...(Platform.OS === "web" ? ({ tabIndex: -1 } as Record<string, unknown>) : {})}
          >
            <Text variant="headlineMd" tone="default" style={styles.title}>
              {title}
            </Text>
            <ButtonText label={t("btn.close")} onPress={onClose} />
          </View>
          <DashedDivider />
          <ScrollView style={styles.bodyScroll} contentContainerStyle={styles.bodyContent}>
            {children}
          </ScrollView>
          {confirmAction ? (
            <>
              <DashedDivider />
              <View style={styles.confirmFooter}>
                <ButtonPrimary
                  label={confirmAction.label}
                  onPress={confirmAction.onConfirm}
                  loading={confirmAction.loading}
                  disabled={confirmAction.disabled}
                  pressLockMs={1000}
                  testID={confirmAction.testID}
                />
                <ButtonText
                  label={confirmAction.cancelLabel ?? t("btn.cancel")}
                  onPress={onClose}
                />
              </View>
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      justifyContent: "flex-end",
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: color.scrim,
    },
    sheet: {
      backgroundColor: color.surfaceAlt,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      overflow: "hidden",
    },
    grabberRow: {
      alignItems: "center",
      paddingTop: space.md,
      paddingBottom: space.xs,
    },
    grabber: {
      width: 40,
      height: 4,
      backgroundColor: color.inkFaint,
      borderRadius: radius.full,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: space.lg,
      paddingBottom: space.sm,
    },
    title: {
      flex: 1,
    },
    bodyScroll: {
      flexGrow: 0,
    },
    bodyContent: {
      padding: space.lg,
      gap: space.md,
    },
    confirmFooter: {
      paddingHorizontal: space.lg,
      paddingTop: space.md,
      gap: space.xs,
      alignItems: "center",
    },
  });
