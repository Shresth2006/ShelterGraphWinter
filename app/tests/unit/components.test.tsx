import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ShelterCard } from "../../src/components/domain/ShelterCard";
import { EmptyState, ErrorState } from "../../src/components/domain/StateEmptyError";
import { StatusTimeline } from "../../src/components/domain/StatusTimeline";
import { StatusBadge, UrgencyBadge } from "../../src/components/ui/Badges";
import {
  ButtonPrimary,
  ButtonSecondary,
  ScreenRedGuardProvider,
} from "../../src/components/ui/Button";
import { ChipStrip } from "../../src/components/ui/ChipStrip";
import { HeroNumeral } from "../../src/components/ui/HeroNumeral";
import { Checkbox, Stepper, ToggleStrip } from "../../src/components/ui/Inputs";
import { NoticeBanner } from "../../src/components/ui/NoticeBanner";
import { ProgressBar } from "../../src/components/ui/ProgressBar";
import { Text } from "../../src/components/ui/Text";
import { INITIAL_SHELTERS, shelterToPublic } from "../../src/mocks/fixtures/data";

function renderTree(element: React.ReactElement): string {
  return renderToStaticMarkup(element);
}

describe("Track B component rendering (K2)", () => {
  it("renders typography, buttons, chips, stepper, checkbox, and toggle", () => {
    expect(renderTree(React.createElement(Text, { variant: "label" }, "HELLO"))).toContain("HELLO");
    expect(
      renderTree(
        React.createElement(
          ScreenRedGuardProvider,
          null,
          React.createElement(ButtonPrimary, { label: "Submit", loading: true, onPress: () => {} }),
        ),
      ),
    ).toContain("Working…");
    expect(
      renderTree(React.createElement(ButtonSecondary, { label: "CANCEL", onPress: () => {} })),
    ).toContain("CANCEL");
    expect(
      renderTree(
        React.createElement(ChipStrip, {
          value: "MAP",
          onChange: () => {},
          options: [
            { value: "MAP", label: "MAP" },
            { value: "LIST", label: "LIST" },
          ],
        }),
      ),
    ).toContain("MAP");
    expect(
      renderTree(React.createElement(Stepper, { label: "GROUP", value: 4, onChange: () => {} })),
    ).toContain("04");
    expect(
      renderTree(
        React.createElement(Checkbox, { label: "AGREE", checked: true, onChange: () => {} }),
      ),
    ).toContain("AGREE");
    expect(
      renderTree(React.createElement(ToggleStrip, { value: false, onChange: () => {} })),
    ).toContain("Off");
  });

  it("renders badges, progress bar, notice banner, hero numeral, and domain components", () => {
    expect(
      renderTree(
        React.createElement(NoticeBanner, { variant: "error", message: "ERR", refId: "R-1" }),
      ),
    ).toContain("Ref R-1");
    expect(renderTree(React.createElement(UrgencyBadge, { urgency: "CRITICAL" }))).toContain(
      "Critical",
    );
    expect(
      renderTree(React.createElement(StatusBadge, { status: "PENDING_VERIFICATION" })),
    ).toContain("Awaiting verification");
    expect(
      renderTree(React.createElement(ProgressBar, { value: 12, max: 40, valueLabel: "12/40" })),
    ).toContain("12/40");
    expect(
      renderTree(
        React.createElement(HeroNumeral, {
          value: 142,
          kicker: "Beds free nearby",
          accessibilityLabel: "142 beds",
        }),
      ),
    ).toContain("142");

    const openShelter = shelterToPublic(INITIAL_SHELTERS[0]!, "2026-12-17T14:02:00Z");
    const closedShelter = shelterToPublic(INITIAL_SHELTERS[4]!, "2026-12-17T14:02:00Z");
    expect(
      renderTree(React.createElement(ShelterCard, { shelter: openShelter, distanceKm: 3.2 })),
    ).toContain("3.2 KM");
    expect(renderTree(React.createElement(ShelterCard, { shelter: closedShelter }))).toContain(
      "Closed",
    );

    expect(
      renderTree(
        React.createElement(StatusTimeline, {
          currentStatus: "RESERVED",
          selfTravel: true,
        }),
      ),
    ).toContain("Can travel myself");

    expect(
      renderTree(React.createElement(EmptyState, { title: "EMPTY", body: "Nothing" })),
    ).toContain("EMPTY");
    expect(
      renderTree(React.createElement(ErrorState, { body: "Failed", requestId: "REF-9" })),
    ).toContain("REF: REF-9");
  });
});
