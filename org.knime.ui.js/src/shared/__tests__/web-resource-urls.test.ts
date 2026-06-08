import { describe, expect, it } from "vitest";

import {
  type WebResourceContext,
  buildNodeOutputResourceUrl,
  buildUiExtensionResourceBaseUrl,
  buildUiExtensionResourceUrl,
} from "../web-resource-urls";

const restContext: WebResourceContext = {
  jobId: "job123",
  restAPIBaseURL: "http://example.com",
};

const httpResourceContext: WebResourceContext = {
  ...restContext,
  httpResourceUri: "http://httpresource.uri",
};

describe("web-resource-urls", () => {
  describe("buildUiExtensionResourceBaseUrl", () => {
    it("derives the base from the REST API base URL without a trailing slash", () => {
      expect(buildUiExtensionResourceBaseUrl(restContext)).toBe(
        "http://example.com/jobs/job123/workflow/wizard/web-resources",
      );
    });

    it("uses httpResourceUri when available, without a trailing slash", () => {
      expect(buildUiExtensionResourceBaseUrl(httpResourceContext)).toBe(
        "http://httpresource.uri",
      );
    });

    it("strips a trailing slash from a REST API base URL", () => {
      expect(
        buildUiExtensionResourceBaseUrl({
          ...restContext,
          restAPIBaseURL: "http://example.com/",
        }),
      ).toBe("http://example.com/jobs/job123/workflow/wizard/web-resources");
    });

    it("strips a trailing slash from httpResourceUri", () => {
      expect(
        buildUiExtensionResourceBaseUrl({
          ...httpResourceContext,
          httpResourceUri: "http://httpresource.uri/",
        }),
      ).toBe("http://httpresource.uri");
    });
  });

  describe("buildUiExtensionResourceUrl", () => {
    it("appends the path to the base with a single slash (REST API base)", () => {
      expect(buildUiExtensionResourceUrl(restContext, "js-lib/foo.js")).toBe(
        "http://example.com/jobs/job123/workflow/wizard/web-resources/js-lib/foo.js",
      );
    });

    it("appends the path to the base with a single slash (httpResourceUri)", () => {
      expect(
        buildUiExtensionResourceUrl(httpResourceContext, "js-lib/foo.js"),
      ).toBe("http://httpresource.uri/js-lib/foo.js");
    });

    it("keeps a single slash when the context provides a trailing slash", () => {
      expect(
        buildUiExtensionResourceUrl(
          {
            ...httpResourceContext,
            httpResourceUri: "http://httpresource.uri/",
          },
          "js-lib/foo.js",
        ),
      ).toBe("http://httpresource.uri/js-lib/foo.js");
    });
  });

  describe("buildNodeOutputResourceUrl", () => {
    it("builds an output-resources URL from the REST API base", () => {
      expect(buildNodeOutputResourceUrl(restContext, "out.csv")).toBe(
        "http://example.com/jobs/job123/output-resources/out.csv",
      );
    });
  });
});
