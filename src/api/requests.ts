import { apiClient } from "./client";
import type { RequestsResponse } from "@/types/wiremock";

/** Fetch all logged requests from WireMock. */
export const getRequests = () =>
  apiClient<RequestsResponse>("/requests");

/** Clear the request journal. */
export const clearRequests = () =>
  apiClient<void>("/requests", { method: "DELETE" });
