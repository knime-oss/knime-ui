import { beforeAll, describe, expect, it, vi } from "vitest";

import { isBrowser, isDesktop, runInEnvironment } from "@/environment";
import { mockEnvironment } from "@/test/utils/mockEnvironment";
import { webResourceLocation as webResourceLocationImport } from "../index";

vi.mock("@/environment");

type Environment = "DESKTOP" | "BROWSER";
type WebResourceLocationContext = Parameters<
  typeof webResourceLocationImport.setContext
>[0];

describe("webResourceLocation", () => {
  beforeAll(() => (import.meta.env.DEV = false));

  const setupEnvironmentMock = (env: Environment) => {
    mockEnvironment(env, { isBrowser, isDesktop });
    vi.mocked(runInEnvironment).mockImplementation(
      (matcher) => matcher[env]?.(),
    );
  };

  const setupWebResourceLocation = async ({
    context = {
      jobId: "job123",
      restAPIBaseURL: "http://example.com",
    },
  }: {
    context?: WebResourceLocationContext;
  } = {}) => {
    vi.resetModules();
    const locationModule = await import("../index");
    const webResourceLocation = locationModule.webResourceLocation;
    webResourceLocation.setContext(context);
    return webResourceLocation;
  };

  describe("uiExtensionResource", () => {
    it("[DESKTOP] returns the correct value", async () => {
      setupEnvironmentMock("DESKTOP");
      const webResourceLocation = await setupWebResourceLocation();
      expect(webResourceLocation.uiExtensionResource("path", "base/")).toBe(
        "base/path",
      );
    });

    it("[BROWSER] returns the correct value", async () => {
      setupEnvironmentMock("BROWSER");
      const webResourceLocation = await setupWebResourceLocation();
      expect(webResourceLocation.uiExtensionResource("path")).toBe(
        "http://example.com/jobs/job123/workflow/wizard/web-resources/path",
      );
    });

    describe("when httpResourceUri is set in context", () => {
      it("[BROWSER] uses httpResourceUri when available", async () => {
        setupEnvironmentMock("BROWSER");
        const webResourceLocation = await setupWebResourceLocation({
          context: {
            jobId: "job123",
            restAPIBaseURL: "http://example.com",
            httpResourceUri: "http://httpresource.uri",
          },
        });
        expect(webResourceLocation.uiExtensionResource("path")).toBe(
          "http://httpresource.uri/path",
        );
      });
    });
  });

  describe("nodeOutputResource", () => {
    beforeAll(() => setupEnvironmentMock("BROWSER"));

    it("[BROWSER] returns the correct value", async () => {
      const webResourceLocation = await setupWebResourceLocation();
      expect(webResourceLocation.nodeOutputResource("something")).toBe(
        "http://example.com/jobs/job123/output-resources/something",
      );
    });

    it("should URL encode special characters in resource path", async () => {
      const webResourceLocation = await setupWebResourceLocation();
      expect(
        webResourceLocation.nodeOutputResource("resource with spaces"),
      ).toBe(
        "http://example.com/jobs/job123/output-resources/resource%20with%20spaces",
      );
    });

    it("[BROWSER] uses httpResourceUri when available", async () => {
      const webResourceLocation = await setupWebResourceLocation({
        context: {
          jobId: "job123",
          restAPIBaseURL: "http://example.com",
          httpResourceUri: "http://httpresource.uri",
        },
      });

      expect(webResourceLocation.nodeOutputResource("something")).toBe(
        "http://httpresource.uri/output-resources/something",
      );
    });
  });

  describe("uploadResource", () => {
    beforeAll(() => setupEnvironmentMock("BROWSER"));

    it("[BROWSER] returns the correct value", async () => {
      const webResourceLocation = await setupWebResourceLocation();
      expect(webResourceLocation.uploadResource("node-resource.txt")).toBe(
        "http://example.com/jobs/job123/ostore/node-resource.txt",
      );
    });

    it("[BROWSER] uses httpResourceUri when available", async () => {
      const webResourceLocation = await setupWebResourceLocation({
        context: {
          jobId: "job123",
          restAPIBaseURL: "http://example.com",
          httpResourceUri: "http://httpresource.uri",
        },
      });

      expect(webResourceLocation.uploadResource("node-resource.txt")).toBe(
        "http://httpresource.uri/file-upload",
      );
    });
  });

  describe("hintAsset", () => {
    it("[DESKTOP] is not supported", async () => {
      setupEnvironmentMock("DESKTOP");
      const webResourceLocation = await setupWebResourceLocation();
      expect(() => webResourceLocation.hintAsset("image.png")).toThrow();
    });

    it("[BROWSER] returns the correct value", async () => {
      setupEnvironmentMock("BROWSER");
      const webResourceLocation = await setupWebResourceLocation();
      expect(webResourceLocation.hintAsset("image.png")).toBe(
        "http://example.com/jobs/job123/workflow/wizard/web-resources/org/knime/ui/js/image.png",
      );
    });

    describe("when httpResourceUri is set in context", () => {
      const setup = () => {
        setupEnvironmentMock("BROWSER");
        return setupWebResourceLocation({
          context: {
            jobId: "job123",
            restAPIBaseURL: "http://example.com",
            httpResourceUri: "http://httpresource.uri",
          },
        });
      };

      it("[BROWSER] uses httpResourceUri when available", async () => {
        const webResourceLocation = await setup();
        expect(webResourceLocation.hintAsset("image.png")).toBe(
          "http://httpresource.uri/org/knime/ui/js/image.png",
        );
      });

      it("[BROWSER] handles leading slash in url", async () => {
        const webResourceLocation = await setup();
        expect(webResourceLocation.hintAsset("/image.png")).toBe(
          "http://httpresource.uri/org/knime/ui/js/image.png",
        );
      });
    });
  });
});
