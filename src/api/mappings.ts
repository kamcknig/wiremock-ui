import { apiClient } from "./client";
import type { MappingsResponse, StubMapping } from "@/types/wiremock";

/** Fetch all stub mappings from WireMock. */
export const getMappings = () =>
  apiClient<MappingsResponse>("/mappings");

/** Create a new stub mapping. */
export const createMapping = (mapping: Omit<StubMapping, "id" | "uuid">) =>
  apiClient<StubMapping>("/mappings", {
    method: "POST",
    body: JSON.stringify(mapping),
  });

/** Update an existing stub mapping by ID. */
export const updateMapping = (id: string, mapping: Partial<StubMapping>) =>
  apiClient<StubMapping>(`/mappings/${id}`, {
    method: "PUT",
    body: JSON.stringify(mapping),
  });

/** Delete a stub mapping by ID. */
export const deleteMapping = (id: string) =>
  apiClient<void>(`/mappings/${id}`, { method: "DELETE" });

/** Persist all current mappings to disk. */
export const saveMappings = () =>
  apiClient<void>("/mappings/save", { method: "POST" });

/**
 * Persist a single mapping to disk by marking it persistent and calling save.
 * Note: WireMock's save endpoint is all-or-nothing; this marks the mapping
 * persistent so it's included, then triggers the save.
 */
export const saveSingleMapping = async (id: string, mapping: StubMapping) => {
  await updateMapping(id, { ...mapping, persistent: true });
  await saveMappings();
};

/** Reset mappings to the last saved state (reloads from disk). */
export const resetMappings = () =>
  apiClient<void>("/mappings/reset", { method: "POST" });
