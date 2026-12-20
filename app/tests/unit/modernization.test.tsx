import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { describe, expect, it } from "vitest";
import CallbackReturn from "../../src/app/auth/callback";
import LogoutReturn from "../../src/app/auth/logout";
import { authenticatedDestination } from "../../src/auth/roleRouting";
import { useAppearance } from "../../src/theme/appearance";
import { createMemoryRefreshStorage, createSession } from "../../src/auth/session";

describe("modernized authentication and appearance", () => {
  it("routes both Cognito return paths to the authenticated boot decision", () => {
    expect(renderToStaticMarkup(<CallbackReturn />)).toContain('href="/"');
    expect(renderToStaticMarkup(<LogoutReturn />)).toContain('href="/"');
  });
  it("requires a complete server profile for every real role", () => {
    for (const role of ["COMMUNITY", "COORDINATOR", "RESPONDER"] as const) {
      expect(authenticatedDestination({ role })).toBe("/complete-profile");
      expect(
        authenticatedDestination({ role, profile: { fullName: "Judge", phone: "+12345678901" } }),
      ).toBe(`/${role.toLowerCase()}`);
    }
    expect(authenticatedDestination(undefined)).toBeUndefined();
  });
  it("persists the selected theme and restores it on rehydration", async () => {
    useAppearance.getState().setPreference("dark");
    await expect(AsyncStorage.getItem("winterlink.appearance")).resolves.toContain(
      '"preference":"dark"',
    );
    await useAppearance.persist.rehydrate();
    expect(useAppearance.getState().preference).toBe("dark");
    useAppearance.getState().setPreference("system");
  });
  it("discards prior access and refresh tokens on account switching", async () => {
    const storage = createMemoryRefreshStorage();
    const session = createSession(storage, async (token) => ({
      access_token: token,
      expires_in: 3600,
    }));
    await session.accept({
      access_token: "first-access",
      refresh_token: "first-refresh",
      expires_in: 3600,
    });
    await session.logout();
    expect(await session.getAccessToken()).toBeNull();
    await session.accept({
      access_token: "second-access",
      refresh_token: "second-refresh",
      expires_in: 3600,
    });
    expect(await session.getAccessToken()).toBe("second-access");
    expect(await storage.read()).toBe("second-refresh");
  });
});
