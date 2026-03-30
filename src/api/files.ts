import { apiClient } from "./client";

/** List all filenames in the WireMock __files directory. */
export const listFiles = () =>
  apiClient<string[]>("/files");

/**
 * Create or replace a file in the WireMock __files directory.
 * Content is sent as plain text/binary — not JSON.
 */
export const putFile = (filename: string, content: string) =>
  apiClient<void>(`/files/${encodeURIComponent(filename)}`, {
    method: "PUT",
    headers: { "Content-Type": "text/plain" },
    body: content,
  });
