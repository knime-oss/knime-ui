// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";

// Mock the module dependencies so importing the store getters doesn't pull in the real
// API / hub-features / web-resource-location implementations.
vi.mock("@api", () => ({ API: {} }));
vi.mock("@knime/hub-features/http-client", () => ({ API_BASE_URL: "/_/api" }));
vi.mock("@/services/webResourceLocation", () => ({
  webResourceLocation: {
    legacyReport: vi.fn((format) => `legacy-report/${format}`),
    nodeOutputResource: vi.fn(() => "node-output"),
  },
}));

import { webResourceLocation } from "@/services/webResourceLocation";
import { getters } from "../api";

describe("data-app api store: reportDownloadLink", () => {
  it("returns null when there is no jobId", () => {
    expect(
      getters.reportDownloadLink({ jobId: null })({ format: "PDF" }),
    ).toBeNull();
  });

  it("delegates to webResourceLocation.legacyReport when a jobId is present", () => {
    const link = getters.reportDownloadLink({ jobId: "job1" })({
      format: "PDF",
    });
    expect(webResourceLocation.legacyReport).toHaveBeenCalledWith("PDF");
    expect(link).toBe("legacy-report/PDF");
  });
});
