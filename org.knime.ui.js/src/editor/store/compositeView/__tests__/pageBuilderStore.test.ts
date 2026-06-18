import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { API } from "@api";

import { sleep } from "@knime/utils";

import { isBrowser, isDesktop } from "@/environment";
import type { PageBuilderStoreState } from "@/store/compositeView/pageBuilderStore";
import { pageBuilderApiVuexStoreConfig } from "@/store/compositeView/pageBuilderStore";
import { deepMocked } from "@/test/utils";
import { mockEnvironment } from "@/test/utils/mockEnvironment";
import { mockStores } from "@/test/utils/mockStores";

const { nodeOutputResourceMock, uploadResourceMock } = vi.hoisted(() => ({
  nodeOutputResourceMock: vi.fn(),
  uploadResourceMock: vi.fn(),
}));
vi.mock("@/services/webResourceLocation", () => ({
  webResourceLocation: {
    nodeOutputResource: nodeOutputResourceMock,
    uploadResource: uploadResourceMock,
  },
}));

vi.mock("@/environment");
vi.mock("@knime/hub-features", async () => {
  return {
    ...(await vi.importActual("@knime/hub-features")),
    embeddingSDK: {
      guest: {
        getContext: vi.fn(),
      },
    },
  };
});

vi.mock("@knime/utils", async (importOriginal) => {
  const original = (await importOriginal()) as typeof import("@knime/utils");
  return {
    ...original,
    sleep: vi.fn().mockResolvedValue(undefined),
  };
});

const mockedAPI = deepMocked(API);

const mockReexecutingPage = {
  page: null,
  resetNodes: ["n1", "n2"],
  reexecutedNodes: ["n1"],
};

const triggerCompleteComponentReexecutionMock = vi
  .fn()
  .mockResolvedValue(mockReexecutingPage);

mockedAPI.compositeview.triggerCompleteComponentReexecution.mockImplementation(
  triggerCompleteComponentReexecutionMock,
);

const defaultMockViewValues = {
  projectId: "p1",
  workflowId: "w1",
  nodeId: "n1",
  viewValues: { test: "value" },
};

const mockedViewValues = vi
  .fn()
  .mockImplementation(() => Promise.resolve(defaultMockViewValues));

const mockedValidationCheck = vi
  .fn()
  .mockResolvedValue({ someNodesValidationResult: true });

describe("Re-execution and polling logic", () => {
  const mockContext = {
    dispatch: vi.fn((action) => {
      if (action === "getViewValuesAndResolvedIdentifiers") {
        return mockedViewValues();
      }
      if (action === "pagebuilder/getValidity") {
        return mockedValidationCheck();
      }
      return Promise.resolve();
    }),
  };

  const { compositeViewStore } = mockStores();
  const { actions } = pageBuilderApiVuexStoreConfig;

  afterEach(vi.clearAllMocks);

  describe("triggerReExecution action", () => {
    it("should trigger re-execution with valid view values", async () => {
      await actions.triggerReExecution(mockContext, {
        nodeId: "triggering-node",
      });

      expect(compositeViewStore.addReexecutingNode).toHaveBeenCalledWith(
        defaultMockViewValues.nodeId,
      );
      expect(
        compositeViewStore.isReexecuting(defaultMockViewValues.nodeId),
      ).toBeTruthy();

      await flushPromises();

      expect(
        API.compositeview.triggerCompleteComponentReexecution,
      ).toHaveBeenCalledWith(await mockedViewValues());

      expect(compositeViewStore.removeReexecutingNode).toHaveBeenCalledWith(
        defaultMockViewValues.nodeId,
      );
      expect(
        compositeViewStore.isReexecuting(defaultMockViewValues.nodeId),
      ).toBeFalsy();
    });

    it("should skip re-execution when view values are not present", async () => {
      mockedViewValues.mockResolvedValueOnce(null);

      await actions.triggerReExecution(mockContext, {
        nodeId: "triggering-node",
      });

      expect(
        mockedAPI.compositeview.triggerCompleteComponentReexecution,
      ).not.toHaveBeenCalled();
    });

    it("should handle API errors", async () => {
      mockedAPI.compositeview.triggerCompleteComponentReexecution.mockRejectedValue(
        new Error("API failure"),
      );

      const consolaError = vi
        .spyOn(consola, "error")
        .mockImplementation(() => {});

      await actions.triggerReExecution(mockContext, {
        nodeId: "triggering-node",
      });
      await flushPromises();

      expect(consolaError).toHaveBeenCalled();

      expect(compositeViewStore.removeReexecutingNode).toHaveBeenCalledWith(
        defaultMockViewValues.nodeId,
      );
    });

    it("should handle invalid view values", async () => {
      mockedValidationCheck.mockResolvedValueOnce({
        someNodesValidationResult: false,
      });

      await actions.triggerReExecution(mockContext, {
        nodeId: "triggering-node",
      });

      expect(
        mockedAPI.compositeview.triggerCompleteComponentReexecution,
      ).not.toHaveBeenCalled();
    });
  });

  describe("pollReExecution action", () => {
    const mockResolvedIdentifiers = {
      projectId: defaultMockViewValues.projectId,
      workflowId: defaultMockViewValues.workflowId,
      nodeId: defaultMockViewValues.nodeId,
    };

    it("should complete polling when page becomes available", async () => {
      const mockPage = { webNodes: { n1: {}, n2: {} } };

      mockedAPI.compositeview.pollCompleteComponentReexecutionStatus
        .mockResolvedValueOnce({
          ...mockReexecutingPage,
          reexecutedNodes: ["n1", "n2"],
        })
        .mockResolvedValueOnce({
          page: mockPage,
          resetNodes: [],
          reexecutedNodes: [],
        });

      await actions.pollReExecution(mockContext, {
        reexecutingPage: mockReexecutingPage,
        resolvedIdentifiers: mockResolvedIdentifiers,
      });

      expect(sleep).toHaveBeenCalledTimes(2);
      expect(
        mockedAPI.compositeview.pollCompleteComponentReexecutionStatus,
      ).toHaveBeenCalledTimes(2);

      expect(mockContext.dispatch).toHaveBeenCalledWith(
        "pagebuilder/updatePage",
        { page: mockPage, nodeIds: ["n1", "n2"] },
        { root: true },
      );
      expect(mockContext.dispatch).toHaveBeenCalledWith(
        "pagebuilder/setNodesReExecuting",
        [],
        { root: true },
      );
    });

    it("should handle immediate page availability", async () => {
      const mockPage = { webNodes: { n1: {} } };

      await actions.pollReExecution(mockContext, {
        reexecutingPage: { ...mockReexecutingPage, page: mockPage },
        resolvedIdentifiers: mockResolvedIdentifiers,
      });

      expect(sleep).not.toHaveBeenCalled();
      expect(mockContext.dispatch).toHaveBeenCalledWith(
        "pagebuilder/updatePage",
        { page: mockPage, nodeIds: ["n1"] },
        { root: true },
      );
    });

    it("should update executing nodes during polling", async () => {
      mockedAPI.compositeview.pollCompleteComponentReexecutionStatus
        .mockResolvedValueOnce({
          ...mockReexecutingPage,
          reexecutedNodes: ["n1"], // Only n1 executed
        })
        .mockResolvedValueOnce({
          ...mockReexecutingPage,
          reexecutedNodes: ["n1", "n2"], // All nodes executed
        })
        .mockResolvedValueOnce({
          page: { webNodes: { n1: {}, n2: {} } },
          resetNodes: [],
          reexecutedNodes: [],
        });

      await actions.pollReExecution(mockContext, {
        reexecutingPage: mockReexecutingPage,
        resolvedIdentifiers: mockResolvedIdentifiers,
      });

      // Should set executing nodes to the pending ones (n2)
      expect(mockContext.dispatch).toHaveBeenCalledWith(
        "pagebuilder/setNodesReExecuting",
        ["n2"],
        { root: true },
      );
    });

    it.todo("should handle polling errors", async () => {
      mockedAPI.compositeview.pollCompleteComponentReexecutionStatus.mockRejectedValue(
        new Error("Polling failed"),
      );

      const consolaError = vi
        .spyOn(consola, "error")
        .mockImplementation(() => {});

      await actions.pollReExecution(mockContext, {
        reexecutingPage: mockReexecutingPage,
        resolvedIdentifiers: mockResolvedIdentifiers,
      });

      expect(consolaError).toHaveBeenCalled();
    });
  });
});

describe("downloadResourceLink getter", () => {
  const { getters } = pageBuilderApiVuexStoreConfig;

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should generate correct download link with valid context", () => {
    mockEnvironment("BROWSER", { isBrowser, isDesktop });

    getters.downloadResourceLink()({
      resourceId: "resource-123",
      nodeId: "0:5",
    });

    expect(nodeOutputResourceMock).toHaveBeenCalledWith("resource-123-5");
  });

  it("should handle complex nodeId with component identifiers", () => {
    mockEnvironment("BROWSER", { isBrowser, isDesktop });

    getters.downloadResourceLink()({
      resourceId: "my-resource",
      nodeId: "0:3:0:7",
    });

    // The nodeId should have component identifiers removed (0: replaced)
    expect(nodeOutputResourceMock).toHaveBeenCalledWith("my-resource-3:7");
  });
});

describe("uploadResourceLink getter", () => {
  const { getters } = pageBuilderApiVuexStoreConfig;

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should generate correct upload link with valid context", () => {
    mockEnvironment("BROWSER", { isBrowser, isDesktop });

    getters.uploadResourceLink()({
      resourceId: "resource-123",
      nodeId: "0:5",
    });

    expect(uploadResourceMock).toHaveBeenCalledWith("5-resource-123");
  });

  it("should handle complex nodeId with component identifiers", () => {
    mockEnvironment("BROWSER", { isBrowser, isDesktop });

    getters.uploadResourceLink()({
      resourceId: "my-resource",
      nodeId: "0:3:0:7",
    });

    // The nodeId should have component identifiers removed and colons replaced.
    expect(uploadResourceMock).toHaveBeenCalledWith("3-7-my-resource");
  });
});

describe("uploadResource getter", () => {
  const { getters } = pageBuilderApiVuexStoreConfig;

  let OriginalXHR: typeof XMLHttpRequest;
  const createdXhrs: MockXMLHttpRequest[] = [];

  class MockXMLHttpRequest {
    public upload = {
      addEventListener: (type: string, handler: EventListener) => {
        if (type === "progress") {
          this.uploadProgressHandlers.push(handler);
        }
      },
    };

    public status = 0;

    public statusText = "";

    public method?: string;

    public url?: string;

    public sentBody: unknown;

    public readonly responseHeaders = new Map<string, string>();

    private readonly eventHandlers: Record<string, EventListener[]> = {
      load: [],
      error: [],
      abort: [],
    };

    private readonly uploadProgressHandlers: EventListener[] = [];

    public open(method: string, url: string) {
      this.method = method;
      this.url = url;
    }

    public send(body?: Document | XMLHttpRequestBodyInit | null) {
      this.sentBody = body;
    }

    public addEventListener(type: string, handler: EventListener) {
      if (!this.eventHandlers[type]) {
        this.eventHandlers[type] = [];
      }
      this.eventHandlers[type].push(handler);
    }

    public abort = vi.fn();

    public getResponseHeader(name: string) {
      return this.responseHeaders.get(name) ?? null;
    }

    public triggerProgress(event: ProgressEvent<EventTarget>) {
      this.uploadProgressHandlers.forEach((handler) =>
        handler.call(this, event),
      );
    }

    public triggerLoad() {
      this.eventHandlers.load?.forEach((handler) =>
        handler.call(this, new Event("load")),
      );
    }

    public triggerError() {
      this.eventHandlers.error?.forEach((handler) =>
        handler.call(this, new Event("error")),
      );
    }

    public triggerAbort() {
      this.eventHandlers.abort?.forEach((handler) =>
        handler.call(this, new Event("abort")),
      );
    }
  }

  beforeEach(() => {
    OriginalXHR = globalThis.XMLHttpRequest;
    createdXhrs.length = 0;
    class TestXMLHttpRequest extends MockXMLHttpRequest {
      constructor() {
        super();
        createdXhrs.push(this);
      }
    }
    globalThis.XMLHttpRequest =
      TestXMLHttpRequest as unknown as typeof XMLHttpRequest;
    uploadResourceMock.mockReturnValue("https://gateway/file-upload");
  });

  afterEach(() => {
    globalThis.XMLHttpRequest = OriginalXHR;
    vi.clearAllMocks();
  });

  it("should POST to upload URL and resolve on success", async () => {
    const state = {
      projectId: null,
      disallowLegacyWidgets: true,
      onChange: vi.fn(),
      uploadAbortControllers: {} as Record<string, AbortController>,
    } satisfies PageBuilderStoreState;

    const progress = vi.fn();
    const upload = getters.uploadResource(state);
    const file = new File(["content"], "upload.txt", { type: "text/plain" });

    const promise = upload({
      resource: file,
      nodeId: "0:5",
      progressCallback: progress,
    });

    const xhrInstance = createdXhrs[0];
    expect(uploadResourceMock).toHaveBeenCalledWith("5-upload.txt");
    expect(xhrInstance.method).toBe("POST");
    expect(xhrInstance.url).toBe("https://gateway/file-upload");

    xhrInstance.triggerProgress({
      lengthComputable: true,
      loaded: 1,
      total: 2,
    } as ProgressEvent);
    expect(progress).toHaveBeenCalledWith(50);

    xhrInstance.status = 201;
    xhrInstance.statusText = "Created";
    xhrInstance.responseHeaders.set("Location", "file:///tmp/upload");
    xhrInstance.triggerLoad();

    await expect(promise).resolves.toEqual({
      response: { status: 201, location: "file:///tmp/upload" },
    });

    expect(state.uploadAbortControllers["0:5"]).toBeInstanceOf(AbortController);
  });

  it("should abort stored controller and remove it", () => {
    const abortSpy = vi.fn();
    const state = {
      projectId: null,
      disallowLegacyWidgets: true,
      onChange: vi.fn(),
      uploadAbortControllers: {
        "0:5": { abort: abortSpy } as unknown as AbortController,
      },
    } satisfies PageBuilderStoreState;

    getters.cancelUploadResource(state)({ nodeId: "0:5" });

    expect(abortSpy).toHaveBeenCalledWith("Request cancelled.");
    expect(state.uploadAbortControllers["0:5"]).toBeUndefined();
  });
});
