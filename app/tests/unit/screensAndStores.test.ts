import { describe, expect, it } from "vitest";
import { decideInitialRoute } from "@/auth/bootRouting";
import { profileEditSchema } from "@/app/account/edit";
import { getIndianNationalPhoneNumber, sanitizeIndianPhoneInput, toIndianE164 } from "@/lib/phone";

describe("decideInitialRoute", () => {
  it("returns /splash when not ready", () => {
    expect(
      decideInitialRoute({
        ready: false,
        hasSeenIntro: false,
        session: null,
        guestMode: false,
        onboardingComplete: false,
      }),
    ).toBe("/splash");
  });

  it("returns /(intro) when intro has not been seen", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: false,
        session: null,
        guestMode: false,
        onboardingComplete: false,
      }),
    ).toBe("/(intro)");
  });

  it("returns /(auth)/welcome when signed out and not guest", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: null,
        guestMode: false,
        onboardingComplete: false,
      }),
    ).toBe("/(auth)/welcome");
  });

  it("returns /(onboarding)/language when onboarding incomplete", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: null,
        guestMode: true,
        onboardingComplete: false,
      }),
    ).toBe("/(onboarding)/language");
  });

  it("returns /community for guest mode after onboarding", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: null,
        guestMode: true,
        onboardingComplete: true,
      }),
    ).toBe("/community");
  });

  it("routes signed-in roles to their home screens", () => {
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: { role: "COORDINATOR" },
        guestMode: false,
        onboardingComplete: true,
      }),
    ).toBe("/coordinator");
    expect(
      decideInitialRoute({
        ready: true,
        hasSeenIntro: true,
        session: { role: "RESPONDER" },
        guestMode: false,
        onboardingComplete: true,
      }),
    ).toBe("/responder");
  });
});

describe("profileEditSchema", () => {
  it("accepts valid displayName and optional phone", () => {
    expect(profileEditSchema.safeParse({ displayName: "Asha", phone: "9999999999" }).success).toBe(
      true,
    );
    expect(profileEditSchema.safeParse({ displayName: "Asha" }).success).toBe(true);
  });

  it("rejects blank displayName", () => {
    expect(profileEditSchema.safeParse({ displayName: "   " }).success).toBe(false);
  });

  it("accepts only ten-digit phone numbers when supplied", () => {
    expect(profileEditSchema.safeParse({ displayName: "Asha", phone: "9999999999" }).success).toBe(
      true,
    );
    expect(profileEditSchema.safeParse({ displayName: "Asha", phone: "99999999999" }).success).toBe(
      false,
    );
  });
});

describe("Indian phone normalization", () => {
  it("keeps the fixed country prefix out of the editable national number", () => {
    expect(sanitizeIndianPhoneInput("+91 (98765) 43210")).toBe("9876543210");
    expect(getIndianNationalPhoneNumber("+919876543210")).toBe("9876543210");
    expect(toIndianE164("9876543210")).toBe("+919876543210");
  });

  it("does not accept an invalid phone length", () => {
    expect(toIndianE164("987654321")).toBeUndefined();
    expect(toIndianE164("98765432101")).toBeUndefined();
  });
});
