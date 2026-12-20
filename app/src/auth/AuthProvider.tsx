import { AuthRequest, ResponseType } from "expo-auth-session";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Platform } from "react-native";
import i18n from "@/i18n";
import { environment } from "../config/environment";
import { useAppStore } from "../state/appStore";
import { registerAccessTokenProvider } from "../api/authTransport";
import {
  useCurrentRequestStore,
  useMapSelectionStore,
  useRequestDraftStore,
} from "../state/stores";
import {
  createMemoryRefreshStorage,
  createSession,
  requestTokens,
  SessionExpiredError,
} from "./session";

WebBrowser.maybeCompleteAuthSession();

const refreshKey = "winterlink.refresh";
const configured = Boolean(environment.cognitoUrl && environment.cognitoClientId);
const url = environment.cognitoUrl?.replace(/\/+$/, "") ?? "";
const clientId = environment.cognitoClientId ?? "unconfigured";
const discovery = {
  authorizationEndpoint: url + "/oauth2/authorize",
  tokenEndpoint: url + "/oauth2/token",
};

const AuthContext = createContext<{
  status: "loading" | "signed-out" | "signed-in";
  configured: boolean;
  sessionVersion: number;
  login(email?: string): Promise<void>;
  logout(): Promise<void>;
  accessToken(forceRefresh?: boolean): Promise<string | null>;
} | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "signed-out" | "signed-in">(
    configured ? "loading" : "signed-out",
  );
  const [sessionVersion, setSessionVersion] = useState(0);
  const session = useMemo(() => {
    return createSession(
      Platform.OS === "web"
        ? createMemoryRefreshStorage()
        : {
            read: () => SecureStore.getItemAsync(refreshKey),
            save: (token) => SecureStore.setItemAsync(refreshKey, token),
            clear: () => SecureStore.deleteItemAsync(refreshKey),
          },
      (refreshToken) =>
        requestTokens(discovery.tokenEndpoint, {
          grant_type: "refresh_token",
          client_id: clientId,
          refresh_token: refreshToken,
        }),
    );
  }, []);
  const clearSessionData = useCallback(async () => {
    useRequestDraftStore.getState().discard();
    useMapSelectionStore.getState().clearSelection();
    useAppStore.getState().reset("session");
    await useCurrentRequestStore.getState().setRequestId(null);
  }, []);
  const accessToken = useCallback(
    async (forceRefresh?: boolean) => {
      try {
        return await session.getAccessToken(forceRefresh);
      } catch (error) {
        if (!(error instanceof SessionExpiredError)) throw error;
        await session.logout();
        await clearSessionData();
        setStatus("signed-out");
        return null;
      }
    },
    [session, clearSessionData],
  );
  useEffect(() => registerAccessTokenProvider(accessToken), [accessToken]);

  useEffect(() => {
    let current = true;
    if (configured) {
      Promise.resolve()
        .then(() => accessToken())
        .then((token) => {
          if (current) setStatus(token ? "signed-in" : "signed-out");
        })
        .catch(() => {
          if (current) setStatus("signed-out");
        });
    }
    return () => {
      current = false;
    };
  }, [accessToken]);

  async function login(email?: string) {
    if (!configured) throw new Error(i18n.t("hint.connectCognito"));
    const request = new AuthRequest({
      clientId,
      redirectUri: environment.callback,
      usePKCE: true,
      scopes: ["openid", "winterlink/api"],
      responseType: ResponseType.Code,
      extraParams: { prompt: "login", ...(email ? { login_hint: email } : {}) },
    });
    const result = await request.promptAsync(discovery);
    if (result.type !== "success") {
      if (result.type === "error") throw new Error(i18n.t("msg.signInFailed"));
      return;
    }
    if (!request.codeVerifier || !result.params.code || result.params.state !== request.state) {
      throw new Error(i18n.t("msg.signInFailed"));
    }
    const tokens = await requestTokens(discovery.tokenEndpoint, {
      grant_type: "authorization_code",
      client_id: clientId,
      code: result.params.code,
      redirect_uri: environment.callback,
      code_verifier: request.codeVerifier,
    });
    await session.logout();
    await clearSessionData();
    await session.accept(tokens);
    setSessionVersion((version) => version + 1);
    setStatus("signed-in");
  }

  async function logout() {
    await session.logout();
    await clearSessionData();
    setStatus("signed-out");
    if (configured) {
      const query = new URLSearchParams({ client_id: clientId, logout_uri: environment.logout });
      await WebBrowser.openAuthSessionAsync(url + "/logout?" + query, environment.logout);
    }
  }

  return (
    <AuthContext.Provider
      value={{ status, configured, sessionVersion, login, logout, accessToken }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error(i18n.t("msg.sessionExpired"));
  return context;
}
