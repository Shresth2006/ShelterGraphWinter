import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it } from "vitest";
import { checkLocaleBudget } from "../../scripts/copy-budget";
import WelcomeScreen from "../../src/app/index";
import { AuthProvider } from "../../src/auth/AuthProvider";
import { ShelterCard } from "../../src/components/domain/ShelterCard";
import { StatusTimeline } from "../../src/components/domain/StatusTimeline";
import { StatusBadge } from "../../src/components/ui/Badges";
import { LanguageToggle } from "../../src/components/ui/LanguageToggle";
import { LocationConfirmScreen } from "../../src/features/community/LocationConfirmScreen";
import { MyStatusScreen } from "../../src/features/community/MyStatusScreen";
import { RequestFormScreen } from "../../src/features/community/RequestFormScreen";
import { ShelterDetailScreen } from "../../src/features/community/ShelterDetailScreen";
import { SheltersHomeScreen } from "../../src/features/community/SheltersHomeScreen";
import { CoordinatorSheltersScreen } from "../../src/features/coordinator/CoordinatorSheltersScreen";
import { OperationalMapScreen } from "../../src/features/coordinator/OperationalMapScreen";
import { PlanScreen } from "../../src/features/coordinator/PlanScreen";
import { QueueScreen } from "../../src/features/coordinator/QueueScreen";
import { DevPanelScreen } from "../../src/features/dev/DevPanelScreen";
import { GalleryScreen } from "../../src/features/dev/GalleryScreen";
import { ResilienceLabScreen } from "../../src/features/lab/ResilienceLabScreen";
import { PerfBenchScreen } from "../../src/features/map/PerfBenchScreen";
import { ResponderMapScreen } from "../../src/features/responder/ResponderMapScreen";
import { ResponderMeScreen } from "../../src/features/responder/ResponderMeScreen";
import { ResponderTasksScreen } from "../../src/features/responder/ResponderTasksScreen";
import i18n, { setPseudoLocaleEnabled } from "../../src/i18n";
import { en } from "../../src/i18n/locales/en";
import { hi } from "../../src/i18n/locales/hi";
import { formatCount, formatDistance, formatEta } from "../../src/lib/format";
import {
  buildDeterministicSimRun,
  INITIAL_COMMITTED_ASSIGNMENTS,
  INITIAL_REQUESTS,
  INITIAL_SHELTERS,
  INITIAL_TEAMS,
  shelterToPublic,
} from "../../src/mocks/fixtures/data";
import { queryKeys } from "../../src/state/queryClient";
import { useLanguageStore } from "../../src/state/languageStore";
import { useCurrentRequestStore } from "../../src/state/stores";
import { getTypographyStyle } from "../../src/theme/typography";

function renderScreen(node: React.ReactElement): string {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const publicShelters = INITIAL_SHELTERS.map((s) => shelterToPublic(s, "2026-12-17T14:00:00Z"));
  qc.setQueryData(queryKeys.shelters.list({}), publicShelters);
  qc.setQueryData(queryKeys.state.snapshot("demo-winterlink"), {
    snapshotVersion: 1,
    generatedAt: "2026-12-17T14:00:00Z",
    shelters: publicShelters,
    requests: INITIAL_REQUESTS.map((r) => ({
      request: r.request,
      coarseCoordinates: r.coarseCoordinates,
      possibleDuplicateIds: r.possibleDuplicateIds,
    })),
    teams: INITIAL_TEAMS,
    committedAssignments: INITIAL_COMMITTED_ASSIGNMENTS,
  });
  qc.setQueryData(queryKeys.assignments.mine(), INITIAL_COMMITTED_ASSIGNMENTS);
  qc.setQueryData(
    queryKeys.sim.run("sim-4821"),
    buildDeterministicSimRun(4821, "cold-wave-greedy-loses"),
  );
  return renderToStaticMarkup(
    <QueryClientProvider client={qc}>
      <AuthProvider>{node}</AuthProvider>
    </QueryClientProvider>,
  );
}

describe("English and Hindi i18n (LANG-1 to LANG-10)", () => {
  afterEach(async () => {
    setPseudoLocaleEnabled(false);
    await useLanguageStore.getState().setLanguage("en");
  });

  it("keeps identical translation keys between en and hi and respects copy budgets", () => {
    const enKeys = Object.keys(en).sort();
    const hiKeys = Object.keys(hi).sort();
    expect(hiKeys).toEqual(enKeys);

    expect(checkLocaleBudget("en", en)).toEqual([]);
    expect(checkLocaleBudget("hi", hi)).toEqual([]);
  });

  it("applies Noto Devanagari, zero letterSpacing, and >=1.55x lineHeight in Hindi", () => {
    const bodyHi = getTypographyStyle("bodyMd", true, "hi");
    expect(bodyHi.fontFamily).toBe("NotoSansDevanagari_400Regular");
    expect(bodyHi.letterSpacing).toBe(0);
    expect(bodyHi.lineHeight).toBeGreaterThanOrEqual((bodyHi.fontSize ?? 16) * 1.55);

    const dataHi = getTypographyStyle("dataSm", true, "hi");
    expect(dataHi.fontFamily).toBe("NotoSansDevanagari_500Medium");
    expect(dataHi.letterSpacing).toBe(0);
  });

  it("formats Hindi distances, ETAs, and Latin digits via hi-IN-u-nu-latn", () => {
    expect(formatDistance(3.2, "hi")).toBe("3.2 किमी");
    expect(formatDistance(0.65, "hi")).toBe("650 मी");
    expect(formatEta(14, "hi")).toBe("14 मिनट");
    expect(formatCount(1284, "hi")).toMatch(/1,284/);
  });

  it("renders community, responder, badges, and toggle in both English and Hindi", async () => {
    useCurrentRequestStore.setState({ requestId: null, hydrated: true });

    const toggleHtml = renderToStaticMarkup(<LanguageToggle />);
    expect(toggleHtml).toContain("EN");
    expect(toggleHtml).toContain("हिं");

    const enHome = renderScreen(<SheltersHomeScreen />);
    expect(enHome).toContain("Beds free nearby");
    expect(enHome).toContain("Get help");

    await useLanguageStore.getState().setLanguage("hi");

    const hiHome = renderScreen(<SheltersHomeScreen />);
    expect(hiHome).toContain("नज़दीकी खाली बिस्तर");
    expect(hiHome).toContain("मदद लें");
    expect(hiHome).not.toContain("Beds free nearby");

    const hiWizard = renderScreen(<RequestFormScreen />);
    expect(hiWizard).toContain("किसे मदद चाहिए?");

    const hiStatus = renderScreen(<MyStatusScreen />);
    expect(hiStatus).toContain("कोई सक्रिय अनुरोध नहीं");

    const hiResponder = renderScreen(<ResponderTasksScreen />);
    expect(hiResponder).toContain("लोगों को लें");

    const hiBadge = renderToStaticMarkup(<StatusBadge status="PENDING_VERIFICATION" />);
    expect(hiBadge).toContain("जाँच की प्रतीक्षा");

    const hiTimeline = renderToStaticMarkup(
      <StatusTimeline currentStatus="RESERVED" selfTravel={false} />,
    );
    expect(hiTimeline).toContain("आरक्षित");

    const openShelter = shelterToPublic(INITIAL_SHELTERS[0]!, "2026-12-17T14:02:00Z");
    const hiCard = renderToStaticMarkup(<ShelterCard shelter={openShelter} distanceKm={2.4} />);
    expect(hiCard).toContain("2.4 किमी");
    expect(hiCard).toContain("खुला");
  });

  it("renders every screen in Hindi without missing keys (⚠) and cleans up Role screen (ROLE-1/HI-5)", async () => {
    await useLanguageStore.getState().setLanguage("hi");

    const welcomeHtml = renderScreen(<WelcomeScreen />);
    expect(welcomeHtml).toContain("विंटरलिंक");
    expect(welcomeHtml).toContain("भूमिका चुनें या लॉगिन");
    expect(welcomeHtml).not.toContain("Three role-based");
    expect(welcomeHtml).not.toContain("SHELTERGRAPH MOBILE");
    expect(welcomeHtml).not.toContain("⚠");

    const screens: React.ReactElement[] = [
      <SheltersHomeScreen key="home" />,
      <ShelterDetailScreen key="detail" />,
      <LocationConfirmScreen key="loc" />,
      <RequestFormScreen key="req" />,
      <MyStatusScreen key="status" />,
      <QueueScreen key="queue" />,
      <PlanScreen key="plan" />,
      <CoordinatorSheltersScreen key="coordSh" />,
      <OperationalMapScreen key="opMap" />,
      <ResilienceLabScreen key="lab" />,
      <ResponderTasksScreen key="respTasks" />,
      <ResponderMapScreen key="respMap" />,
      <ResponderMeScreen key="respMe" />,
      <DevPanelScreen key="dev" />,
      <GalleryScreen key="gallery" />,
      <PerfBenchScreen key="bench" />,
    ];

    for (const screen of screens) {
      const html = renderScreen(screen);
      expect(html).not.toContain("⚠");
    }
  });

  it("supports pseudo-locale expansion without breaking t()", () => {
    setPseudoLocaleEnabled(true);
    expect(i18n.t("btn.getHelp")).toBe("[!! Get help !!]");
  });
});
