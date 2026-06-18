// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

// Mock the module dependencies so importing the store getters doesn't pull in the real
// API / hub-features / web-resource-location implementations.
vi.mock("@api", () => ({ API: {} }));
vi.mock("@knime/hub-features/http-client", () => ({ API_BASE_URL: "/_/api" }));
vi.mock("@/services/webResourceLocation", () => ({
  webResourceLocation: {
    legacyReport: vi.fn((format) => `legacy-report/${format}`),
    nodeOutputResource: vi.fn(() => "node-output"),
    uploadResource: vi.fn(() => "upload-resource"),
  },
}));

import { webResourceLocation } from "@/services/webResourceLocation";
import { getters } from "../api";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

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

describe("data-app api store: uploadResource", () => {
  it("uploads resources with POST and returns the response location", async () => {
    const openMock = vi.fn();
    const sendMock = vi.fn();
    const abortMock = vi.fn();

    vi.stubGlobal(
      "XMLHttpRequest",
      class XMLHttpRequestMock {
        constructor() {
          this.status = 201;
          this.upload = { addEventListener: vi.fn() };
          this._listeners = {};
        }

        addEventListener(event, listener) {
          this._listeners[event] = listener;
        }

        getResponseHeader(headerName) {
          return headerName === "Location" ? "object-store-reference" : null;
        }

        open(method, url) {
          openMock(method, url);
        }

        send(resource) {
          sendMock(resource);
          this._listeners.load();
        }

        abort() {
          abortMock();
        }
      },
    );

    const resource = { name: "upload.txt" };
    const response = await getters.uploadResource({
      jobId: "job1",
      abortController: {},
    })({
      resource,
      nodeId: "0:5",
      progressCallback: vi.fn(),
    });

    expect(webResourceLocation.uploadResource).toHaveBeenCalledWith(
      "5-upload.txt",
    );
    expect(openMock).toHaveBeenCalledWith("POST", "upload-resource");
    expect(sendMock).toHaveBeenCalledWith(resource);
    expect(response).toEqual({
      response: { status: 201, location: "object-store-reference" },
    });
  });
});
