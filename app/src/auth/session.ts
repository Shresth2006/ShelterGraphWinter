export type Tokens = { access_token: string; expires_in: number; refresh_token?: string };

export type RefreshStorage = {
  read(): Promise<string | null>;
  save(token: string): Promise<void>;
  clear(): Promise<void>;
};

export function createMemoryRefreshStorage(): RefreshStorage {
  let token: string | null = null;
  return {
    read: async () => token,
    save: async (value) => {
      token = value;
    },
    clear: async () => {
      token = null;
    },
  };
}

export function createSession(
  storage: RefreshStorage,
  refresh: (token: string) => Promise<Tokens>,
  now = Date.now,
) {
  let access: { token: string; refreshAt: number } | undefined;
  let pending: Promise<string | null> | undefined;
  let generation = 0;

  async function accept(tokens: Tokens, current = generation) {
    if (current !== generation) return null;
    if (tokens.refresh_token) await storage.save(tokens.refresh_token);
    if (current !== generation) return null;
    access = {
      token: tokens.access_token,
      refreshAt: now() + Math.max(0, tokens.expires_in - 30) * 1000,
    };
    return access.token;
  }

  function getAccessToken(forceRefresh = false): Promise<string | null> {
    if (!forceRefresh && access && access.refreshAt > now()) {
      return Promise.resolve(access.token);
    }
    if (!pending) {
      const current = generation;
      pending = storage
        .read()
        .then(async (token) => {
          if (!token || current !== generation) return null;
          return accept(await refresh(token), current);
        })
        .catch((error: unknown) => {
          if (current !== generation) return null;
          throw error;
        })
        .finally(() => {
          pending = undefined;
        });
    }
    return pending;
  }

  async function logout() {
    generation += 1;
    access = undefined;
    await pending?.catch(() => undefined);
    await storage.clear();
  }

  return { accept, getAccessToken, logout };
}

export class SessionExpiredError extends Error {}

export async function requestTokens(
  url: string,
  parameters: Record<string, string>,
): Promise<Tokens> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(parameters).toString(),
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 400 || response.status === 401)
        throw new SessionExpiredError("Sign-in required");
      throw new Error("Sign-in service unavailable");
    }
    const result = (await response.json()) as Partial<Tokens>;
    if (
      typeof result.access_token !== "string" ||
      typeof result.expires_in !== "number" ||
      !Number.isFinite(result.expires_in) ||
      result.expires_in <= 0 ||
      (result.refresh_token !== undefined && typeof result.refresh_token !== "string")
    ) {
      throw new Error("Invalid token response");
    }
    return result as Tokens;
  } finally {
    clearTimeout(timeout);
  }
}
