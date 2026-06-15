// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";

const CONTEXT = {
  jobId: "job123",
  restAPIBaseURL: "http://example.com",
};

// The service caches the embedding context in module state and refuses re-initialization,
// so re-import a fresh module per test to exercise both the no-context and context branches.
const importService = async () => {
  vi.resetModules();
  return (await import("../index")).webResourceLocation;
};

describe("webResourceLocation.legacyReport", () => {
  it("returns an empty string when the context is not initialized", async () => {
    const webResourceLocation = await importService();
    expect(webResourceLocation.legacyReport("PDF")).toBe("");
  });

  it("builds the http-proxy legacy-report URL when httpResourceUri is set", async () => {
    const webResourceLocation = await importService();
    webResourceLocation.setContext({
      ...CONTEXT,
      httpResourceUri: "http://httpresource.uri",
    });
    expect(webResourceLocation.legacyReport("PDF")).toBe(
      "http://httpresource.uri/legacy-report/PDF",
    );
  });

  it("falls back to the REST report path when httpResourceUri is absent", async () => {
    const webResourceLocation = await importService();
    webResourceLocation.setContext(CONTEXT);
    expect(webResourceLocation.legacyReport("PDF")).toBe(
      "http://example.com/jobs/job123/workflow/wizard/report?format=PDF",
    );
  });
});
