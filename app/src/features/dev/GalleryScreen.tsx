import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { DataGrid } from "@/components/domain/DataGrid";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { MapLegend, RoleChip } from "@/components/domain/MapLegend";
import { ShelterCard } from "@/components/domain/ShelterCard";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { StatusTimeline } from "@/components/domain/StatusTimeline";
import { Badge, StatusBadge, UrgencyBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonPrimary, ButtonSecondary, ButtonText, IconButton } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Divider, Strip } from "@/components/ui/HairlineGrid";
import { HeroNumeral } from "@/components/ui/HeroNumeral";
import { ICON_NAMES, Icon } from "@/components/ui/Icon";
import { Checkbox, Stepper, TextField, ToggleStrip } from "@/components/ui/Inputs";
import { GroupHeader, ListRow } from "@/components/ui/ListRow";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Text } from "@/components/ui/Text";
import { INITIAL_SHELTERS, shelterToPublic } from "@/mocks/fixtures/data";
import { getElevationStyle, radius, space } from "@/theme/tokens";

export function GalleryScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const [chipVal, setChipVal] = useState<"MAP" | "LIST">("LIST");
  const [stepperVal, setStepperVal] = useState(3);
  const [checked, setChecked] = useState(true);
  const [toggle, setToggle] = useState(false);
  const [textVal, setTextVal] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const openShelter = shelterToPublic(INITIAL_SHELTERS[0]!, "2026-12-17T14:02:00Z");
  const closedShelter = shelterToPublic(INITIAL_SHELTERS[4]!, "2026-12-17T14:02:00Z");

  return (
    <PaperBackground>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <Strip label={t("title.gallery")} mono />

        <GroupHeader label={t("label.typography")} />
        <View style={styles.block}>
          <HeroNumeral
            value={142}
            kicker={t("label.bedsFreeNearby")}
            caption={t("msg.bedsNotHeld")}
            accessibilityLabel={t("label.bedsFreeNearby")}
          />
          <HeroNumeral value="1,284" kicker="1,284" accessibilityLabel="1,284" />
          <Text variant="displayMd">{t("title.headlineSample")}</Text>
          <Text variant="headlineMd">{t("title.sectionSample")}</Text>
          <Text variant="headlineMd">{t("label.nearestShelters")}</Text>
          <Text variant="bodyMd">{t("msg.statusWaiting")}</Text>
          <Text variant="labelMd">{t("label.requirements")}</Text>
          <Text variant="captionItalic" tone="muted">
            {t("msg.disclaimerSlim")}
          </Text>
          <Text variant="dataSm">
            {`12/40 · ${t("label.distanceKm", { value: "3.2" })} · ${t("label.etaMin", { value: 14 })} · SH-014`}
          </Text>
        </View>

        <GroupHeader label={t("label.buttons")} />
        <View style={styles.block}>
          <ButtonPrimary label={t("btn.getHelp")} icon="hand-heart" onPress={() => {}} />
          <ButtonPrimary label={t("btn.sendRequest")} disabled onPress={() => {}} />
          <ButtonPrimary label={t("btn.working")} loading onPress={() => {}} />
          <ButtonSecondary label={t("btn.details")} icon="eye" onPress={() => setSheetOpen(true)} />
          <ButtonText label={t("btn.cancel")} onPress={() => {}} />
          <View style={styles.row}>
            <IconButton icon="gps" onPress={() => {}} accessibilityLabel={t("btn.myLocation")} />
            <IconButton icon="layers" onPress={() => {}} accessibilityLabel={t("btn.layers")} />
            <IconButton icon="refresh" onPress={() => {}} accessibilityLabel={t("btn.refresh")} />
          </View>
        </View>

        <GroupHeader label={t("label.controls")} />
        <View style={styles.block}>
          <ChipStrip
            value={chipVal}
            onChange={setChipVal}
            options={[
              { value: "MAP", label: t("label.map"), icon: "map" },
              { value: "LIST", label: t("label.list"), icon: "list" },
            ]}
          />
          <TextField
            label={t("label.requirements")}
            placeholder={t("hint.notesPlaceholder")}
            value={textVal}
            onChangeText={setTextVal}
          />
          <Stepper label={t("label.groupSize")} value={stepperVal} onChange={setStepperVal} />
          <Checkbox label={t("label.iAgree")} checked={checked} onChange={setChecked} />
          <ToggleStrip label={t("label.selfTravel")} value={toggle} onChange={setToggle} />
        </View>

        <GroupHeader label={t("label.banners")} />
        <View style={styles.block}>
          <NoticeBanner variant="disclaimer" message={t("msg.disclaimerSlim")} />
          <NoticeBanner
            variant="stale"
            message={t("msg.staleRetrying")}
            actionLabel={t("btn.refresh")}
            onAction={() => {}}
          />
          <NoticeBanner variant="offline" message={t("msg.offlineShelters")} />
          <NoticeBanner variant="error" message={t("title.errorGeneric")} refId="ERR-01" />
          <View style={styles.wrapRow}>
            <UrgencyBadge urgency="LOW" />
            <UrgencyBadge urgency="MEDIUM" />
            <UrgencyBadge urgency="HIGH" />
            <UrgencyBadge urgency="CRITICAL" />
          </View>
          <View style={styles.wrapRow}>
            <StatusBadge status="PENDING_VERIFICATION" />
            <StatusBadge status="VERIFIED" />
            <StatusBadge status="RESERVED" />
            <StatusBadge status="NEEDS_REVIEW" />
            <StatusBadge status="PROPOSED" dashed />
            <StatusBadge status="CLOSED" />
            <RoleChip role="COORDINATOR" />
            <Badge label="SH-014" />
          </View>
          <ProgressBar label={t("label.available")} value={12} max={40} valueLabel="12/40" />
          <ProgressBar
            label={t("label.closed")}
            value={0}
            max={40}
            valueLabel={t("label.closed")}
            hatched
          />
          <FreshnessCaption updatedAt="2026-12-17T14:02:00Z" />
          <MapLegend />
        </View>

        <GroupHeader label={t("label.cards")} />
        <View style={styles.block}>
          <ShelterCard shelter={openShelter} distanceKm={3.2} etaMin={12} onPress={() => {}} />
          <ShelterCard shelter={closedShelter} />
          <DataGrid
            items={[
              { label: t("label.capacity"), value: "40", mono: true },
              { label: t("label.available"), value: "12", mono: true },
            ]}
          />
          <StatusTimeline currentStatus="VERIFIED" />
          <ListRow
            leadingIcon="users-group-rounded"
            title={t("label.people", { count: 4 })}
            meta="SH-014"
            trailingSlot={<UrgencyBadge urgency="HIGH" />}
            onPress={() => {}}
          />
          <EmptyState
            title={t("title.noActiveRequest")}
            body={t("msg.noActiveRequest")}
            actionLabel={t("btn.refresh")}
            onAction={() => {}}
          />
          <ErrorState body={t("msg.networkError")} requestId="REQ-503" onRetry={() => {}} />
        </View>

        <GroupHeader label={t("label.iconsCount", { count: ICON_NAMES.length })} />
        <View style={styles.iconGrid}>
          {ICON_NAMES.map((name) => (
            <View key={name} style={[styles.iconItem, getElevationStyle("cardSoft")]}>
              <Icon name={name} size={24} />
              <Text variant="captionItalic" tone="muted" numberOfLines={1}>
                {name}
              </Text>
            </View>
          ))}
        </View>

        <Divider />

        <BottomSheet
          visible={sheetOpen}
          title={t("title.confirmPickup")}
          onClose={() => setSheetOpen(false)}
          confirmAction={{
            label: t("btn.confirm"),
            onConfirm: () => setSheetOpen(false),
          }}
        >
          <Text variant="bodyMd">{t("msg.confirmPickup")}</Text>
        </BottomSheet>
      </ScrollView>
    </PaperBackground>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: "transparent",
    },
    content: {
      paddingBottom: space.xl,
    },
    block: {
      padding: space.gutter,
      gap: space.md,
    },
    row: {
      flexDirection: "row",
      gap: space.sm,
    },
    wrapRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: space.xs,
    },
    iconGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      padding: space.gutter,
      gap: space.sm,
    },
    iconItem: {
      width: "30%",
      borderRadius: radius.md,
      padding: space.sm,
      alignItems: "center",
      gap: space.xs,
      backgroundColor: color.surfaceAlt,
    },
  });
