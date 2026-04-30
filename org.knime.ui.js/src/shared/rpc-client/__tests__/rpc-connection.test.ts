import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { initRPCClient } from "../index";

const mockWorker = {
  addEventListener: vi.fn(),
  postMessage: vi.fn(),
  removeEventListener: vi.fn(),
  terminate: vi.fn(),
};

const mockWebSocket = {
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  send: vi.fn(),
};

const WebSocketTransportSpy = vi.fn();

vi.mock("@open-rpc/client-js", () => ({
  Client: class {
    request = vi.fn();
  },
  RequestManager: class {},
  WebSocketTransport: class {
    connection = mockWebSocket;
    sendData = vi.fn();
    constructor(url: string) {
      WebSocketTransportSpy(url);
    }
  },
}));

vi.stubGlobal(
  "Worker",
  class {
    addEventListener = mockWorker.addEventListener;
    postMessage = mockWorker.postMessage;
    removeEventListener = mockWorker.removeEventListener;
    terminate = mockWorker.terminate;
  },
);

vi.stubGlobal("URL", globalThis.URL);

vi.mock("import.meta.url", () => ({
  default: "file:///test/index.ts",
}));

describe("initRPCClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    mockWorker.addEventListener.mockClear();
    mockWorker.postMessage.mockClear();
    mockWebSocket.addEventListener.mockClear();
    mockWebSocket.send.mockClear();
  });

  it("should create WS transport with the given URL", () => {
    initRPCClient("wss://localhost:8080");

    expect(WebSocketTransportSpy).toHaveBeenCalledWith("wss://localhost:8080");
  });

  it("should setup heartbeat worker", () => {
    initRPCClient("wss://localhost:8080");

    expect(mockWebSocket.addEventListener).toHaveBeenCalledWith(
      "open",
      expect.any(Function),
    );
    expect(mockWebSocket.addEventListener).toHaveBeenCalledWith(
      "error",
      expect.any(Function),
    );
    expect(mockWebSocket.addEventListener).toHaveBeenCalledWith(
      "close",
      expect.any(Function),
    );
  });

  it("should return ws instance", () => {
    const result = initRPCClient("wss://localhost:8080");

    expect(result).toHaveProperty("ws");
    expect(result.ws).toBe(mockWebSocket);
  });
});
