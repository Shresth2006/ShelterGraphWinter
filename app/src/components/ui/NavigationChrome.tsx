import { useEffect, useState, useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMotion } from "@/theme/useMotion";
import { useMembership } from "@/auth/MembershipProvider";
import { TEST_IDS } from "@/testing/ids";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { Badge } from "./Badges";
import { IconButton } from "./Button";
import { Icon, type WinterIconName } from "./Icon";
import { LanguageToggle } from "./LanguageToggle";
import { Text } from "./Text";
import { WatercolorWash } from "./WatercolorWash";

export type RoleLabel = "COMMUNITY" | "COORDINATOR" | "RESPONDER";

const ROLE_KEY: Record<RoleLabel, string> = {
  COMMUNITY: "label.community",
  COORDINATOR: "label.coordinator",
  RESPONDER: "label.responder",
};

export interface TopAppBarProps {
  title: string;
  role?: RoleLabel;
  onBack?: () => void;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
}

export function TopAppBar({
  title,
  role,
  onBack,
  leftAction,
  rightAction,
}: TopAppBarProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { membership } = useMembership();
  const showRoleTag = Boolean(role && role !== "COMMUNITY");

  return (
    <View style={[styles.appBarOuter, { paddingTop: insets.top }]} testID={TEST_IDS.topAppBar}>
      <View style={styles.appBarRow}>
        <View style={styles.appBarLeft}>
          {leftAction ??
            (onBack ? (
              <IconButton
                icon="alt-arrow-left"
                onPress={onBack}
                testID={TEST_IDS.topAppBarBack}
                accessibilityLabel={t("btn.back")}
              />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("title.app")}
                onPress={() => router.replace("/")}
                hitSlop={8}
              >
                <WatercolorWash variant="terracotta" size={40}>
                  <Icon name="home-2" size={20} colorToken="surface" />
                </WatercolorWash>
              </Pressable>
            ))}
        </View>
        <View style={styles.appBarTitleCell}>
          <Text variant="headlineMd" tone="default" numberOfLines={1} style={styles.appBarTitle}>
            {title}
          </Text>
          {showRoleTag && role ? (
            <Badge label={t(ROLE_KEY[role])} pillTone="atmospheric" testID={TEST_IDS.roleChip} />
          ) : null}
        </View>
        <View style={styles.appBarRight}>
          {rightAction ?? (
            <>
              <LanguageToggle />
              {membership?.profile ? (
                <IconButton
                  icon="user"
                  accessibilityLabel={t("title.profile")}
                  onPress={() => router.push("/account/profile")}
                />
              ) : null}
            </>
          )}
        </View>
      </View>
    </View>
  );
}

export interface TabBarItem {
  key: string;
  label: string;
  icon: WinterIconName;
  accessibilityLabel?: string;
}

export interface TabBarProps {
  items: readonly TabBarItem[];
  activeKey: string;
  onSelect: (key: string) => void;
}

export function TabBar({ items, activeKey, onSelect }: TabBarProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, space.sm);
  const iconOnlyInactive = items.length >= 4;
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.key === activeKey),
  );
  const [width, setWidth] = useState(0);
  const [position] = useState(() => new Animated.Value(0));
  const { reduceMotion } = useMotion();
  const tabWidth = Math.max(0, (width - (items.length - 1) * space.xs) / Math.max(1, items.length));
  useEffect(() => {
    const next = activeIndex * (tabWidth + space.xs);
    if (reduceMotion) position.setValue(next);
    else
      Animated.spring(position, {
        toValue: next,
        stiffness: 420,
        damping: 36,
        mass: 0.8,
        useNativeDriver: true,
      }).start();
  }, [activeIndex, tabWidth, position, reduceMotion]);

  const tabGrid = (
    <View style={styles.tabGrid} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {tabWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.tabIndicator, { width: tabWidth, transform: [{ translateX: position }] }]}
        />
      ) : null}
      {items.map((item) => {
        const active = item.key === activeKey;
        const showLabel = active || !iconOnlyInactive;
        return (
          <Pressable
            key={item.key}
            testID={TEST_IDS.tabItem(item.key)}
            accessibilityRole="tab"
            accessibilityLabel={item.accessibilityLabel ?? item.label}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(item.key)}
            style={({ pressed }) => [
              styles.tabItem,
              active && !width ? styles.tabActive : pressed ? styles.tabPressed : undefined,
            ]}
          >
            <View style={styles.tabInner}>
              <Icon
                name={item.icon}
                size={20}
                colorToken={active ? "primaryStrong" : "onSurfaceVariant"}
              />
              {showLabel ? (
                <Text
                  variant="labelMd"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  tone={active ? "primary" : "muted"}
                >
                  {item.label}
                </Text>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View
      style={[styles.tabBarOuter, getElevationStyle("nav"), { marginBottom: bottomOffset }]}
      testID={TEST_IDS.tabBar}
    >
      <View style={[styles.tabBarBlur, styles.tabBarFallback]}>{tabGrid}</View>
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    appBarOuter: {
      backgroundColor: "transparent",
    },
    appBarRow: {
      minHeight: 56,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: space.gutter,
      gap: space.sm,
    },
    appBarLeft: {
      minWidth: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    appBarTitleCell: {
      flex: 1,
      flexDirection: "column",
      alignItems: "flex-start",
      gap: space.xs,
      minWidth: 0,
    },
    appBarTitle: {
      flexShrink: 1,
    },
    appBarRight: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: space.xs,
    },
    tabBarOuter: {
      marginHorizontal: space.md,
      borderRadius: radius.xl,
      overflow: "hidden",
    },
    tabBarBlur: {
      paddingVertical: space.sm,
      paddingHorizontal: space.sm,
    },
    tabBarFallback: {
      backgroundColor: color.navFill,
    },
    tabGrid: {
      minHeight: 52,
      flexDirection: "row",
      gap: space.xs,
    },
    tabItem: {
      flex: 1,
      minHeight: 48,
      borderRadius: radius.full,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: space.xs,
      paddingVertical: space.xs,
    },
    tabInner: {
      alignItems: "center",
      justifyContent: "center",
      gap: space.xs,
      width: "100%",
    },
    tabIndicator: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      backgroundColor: color.tintPrimary,
      borderRadius: radius.full,
    },
    tabActive: {
      backgroundColor: color.tintPrimary,
    },
    tabPressed: {
      backgroundColor: color.tintNeutral,
    },
  });
