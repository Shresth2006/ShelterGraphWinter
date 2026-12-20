import type { components } from "./types";

export type Shelter = components["schemas"]["Shelter"];
export type Request = components["schemas"]["Request"];
export type CommunityRequest = components["schemas"]["CommunityRequest"];
export type UserProfile = components["schemas"]["UserProfile"];
export type Membership = components["schemas"]["Membership"];
export type PublicShelter = components["schemas"]["PublicShelter"];
export type VerifyRequestInput = components["schemas"]["VerifyRequestInput"];
export type Team = components["schemas"]["Team"];
export type TravelMatrix = components["schemas"]["TravelMatrix"];
export type Assignment = components["schemas"]["Assignment"];
export type Snapshot = components["schemas"]["Snapshot"];
export type CoordinatorState = components["schemas"]["CoordinatorState"];
export type Plan = components["schemas"]["Plan"];
export type PlanningProposal = components["schemas"]["PlanningProposal"];
export type ApprovalResult = components["schemas"]["ApprovalResult"];
export type CommittedAssignment = components["schemas"]["CommittedAssignment"];
export type ShelterClosureResult = components["schemas"]["ShelterClosureResult"];
export type ApiError = components["schemas"]["Error"] | components["schemas"]["CommunityError"];
export type CreateRequestInput = components["schemas"]["CreateRequestInput"];
export type CreatePlanInput = components["schemas"]["CreatePlanInput"];
export type PlanningJob = components["schemas"]["PlanningJob"];
export type ApprovePlanInput = components["schemas"]["ApprovePlanInput"];
export type UpdateAssignmentInput = components["schemas"]["UpdateAssignmentInput"];
export type CloseShelterInput = components["schemas"]["CloseShelterInput"];

type MutationContext = { accessToken: string; idempotencyKey: string };

function mutationHeaders({ accessToken, idempotencyKey }: MutationContext) {
  return { Authorization: `Bearer ${accessToken}`, "Idempotency-Key": idempotencyKey };
}

const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? process.env.EXPO_PUBLIC_API_URL;

export const DEFAULT_API_URL = (envUrl ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

export class ApiClientError extends Error {
  status: number;
  payload?: ApiError;

  constructor(status: number, message: string, payload?: ApiError) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.payload = payload;
  }

  get retryable(): boolean {
    return this.payload && "retryable" in this.payload
      ? this.payload.retryable
      : this.status === 0 || this.status === 429 || this.status === 503;
  }
}

type TransportOptions = {
  timeoutMs?: number;
  tokenProvider?: (forceRefresh?: boolean) => Promise<string | null>;
};

export function createApiClient(
  baseUrl: string = DEFAULT_API_URL,
  fetchFn: typeof fetch = fetch,
  options: TransportOptions = {},
) {
  const normalizedBase = baseUrl.replace(/\/+$/, "");

  async function requestJson<T>(
    path: string,
    init?: RequestInit,
    timeoutMs = options.timeoutMs ?? 10000,
  ): Promise<T> {
    const headers = { "Content-Type": "application/json", ...init?.headers };
    async function send(token?: string) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetchFn(`${normalizedBase}${path}`, {
          ...init,
          headers: { ...headers, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          signal: controller.signal,
        });
        const body: unknown = await response.json().catch((error: unknown) => {
          if (controller.signal.aborted) throw error;
          return undefined;
        });
        return { response, body };
      } catch {
        throw new ApiClientError(
          0,
          controller.signal.aborted ? "The request timed out." : "Unable to reach WinterLink.",
        );
      } finally {
        clearTimeout(timer);
      }
    }
    let result = await send();
    if (result.response.status === 401 && options.tokenProvider) {
      const token = await options.tokenProvider(true).catch(() => null);
      if (token) result = await send(token);
    }
    const { response, body } = result;
    if (!response.ok) {
      const errorPayload =
        body && typeof body === "object" && "code" in body && "message" in body
          ? (body as ApiError)
          : undefined;
      throw new ApiClientError(
        response.status,
        errorPayload?.message ?? `HTTP ${response.status} calling ${path}`,
        errorPayload,
      );
    }
    if (body === undefined) {
      throw new ApiClientError(502, "The API returned an invalid response.");
    }
    return body as T;
  }

  return {
    getShelters: () => requestJson<PublicShelter[]>("/shelters"),
    getRequest: (id: string, accessToken: string) =>
      requestJson<CommunityRequest>(`/requests/${encodeURIComponent(id)}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    verifyRequest: (id: string, body: VerifyRequestInput, context: MutationContext) =>
      requestJson<CommunityRequest>(`/requests/${encodeURIComponent(id)}/verify`, {
        method: "POST",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
    getMembership: (accessToken: string) =>
      requestJson<Membership>("/me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    updateProfile: (profile: UserProfile, accessToken: string) =>
      requestJson<Membership>("/me", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify(profile),
        cache: "no-store",
      }),
    getRequestPickup: (id: string, accessToken: string) =>
      requestJson<components["schemas"]["PrivatePickupView"]>(
        `/requests/${encodeURIComponent(id)}/pickup`,
        { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" },
      ),
    getState: (scenario?: "sample" | "greedy_loses") =>
      requestJson<Snapshot>(scenario ? `/state?scenario=${scenario}` : "/state"),
    getCoordinatorState: (accessToken: string) =>
      requestJson<CoordinatorState>("/state", {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    createRequest: (body: CreateRequestInput, context: MutationContext) =>
      requestJson<CommunityRequest>("/requests", {
        method: "POST",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
    createPlan: (body: CreatePlanInput, context: MutationContext) =>
      requestJson<PlanningProposal>(
        "/plans",
        {
          method: "POST",
          headers: mutationHeaders(context),
          body: JSON.stringify({ ...body, execution: "SYNC" }),
        },
        options.timeoutMs ?? 35000,
      ),
    queuePlan: (body: CreatePlanInput, context: MutationContext) =>
      requestJson<components["schemas"]["PlanningJobAccepted"]>("/plans", {
        method: "POST",
        headers: mutationHeaders(context),
        body: JSON.stringify({ ...body, execution: "ASYNC" }),
      }),
    getPlanningJob: (id: string, accessToken: string) =>
      requestJson<PlanningJob>(`/jobs/${encodeURIComponent(id)}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    approvePlan: (id: string, body: ApprovePlanInput, context: MutationContext) =>
      requestJson<ApprovalResult>(`/plans/${encodeURIComponent(id)}/approve`, {
        method: "POST",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
    getMyAssignments: (accessToken: string) =>
      requestJson<CommittedAssignment[]>("/assignments/me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    updateAssignment: (id: string, body: UpdateAssignmentInput, context: MutationContext) =>
      requestJson<CommittedAssignment>(`/assignments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
    closeShelter: (id: string, body: CloseShelterInput, context: MutationContext) =>
      requestJson<ShelterClosureResult>(`/shelters/${encodeURIComponent(id)}/closure`, {
        method: "POST",
        headers: mutationHeaders(context),
        body: JSON.stringify(body),
      }),
  };
}

export const apiClient = createApiClient();
