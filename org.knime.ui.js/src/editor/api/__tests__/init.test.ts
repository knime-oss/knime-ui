import { beforeEach, describe, expect, it, vi } from "vitest";

const mockServerEventHandler = vi.fn();

vi.mock("../events/server-events", () => ({
  serverEventHandler: mockServerEventHandler,
}));

const mockWs = { addEventListener: vi.fn() };
const mockInitRPCClient = vi.fn(() => ({ ws: mockWs }));
const mockInitRPCClientWithTransport = vi.fn();

vi.mock("@shared/rpc-client", () => ({
  initRPCClient: mockInitRPCClient,
  initRPCClientWithTransport: mockInitRPCClientWithTransport,
}));

vi.mock("../gateway-api/DesktopAPTransport", () => ({
  DesktopAPTransport: class {
    constructor(public actionId: string) {}
  },
}));

const captureMessageListener = () => {
  let listener: ((msg: { data: unknown }) => void) | undefined;
  mockWs.addEventListener.mockImplementation(
    (event: string, cb: (msg: { data: unknown }) => void) => {
      if (event === "message") {
        listener = cb;
      }
    },
  );
  return () => listener!;
};

describe("backend initialization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("initBrowserBackend", () => {
    it("should init RPC client and return ws", async () => {
      const { initBrowserBackend } = await import("../init");
      const result = initBrowserBackend("wss://localhost:8080");
      expect(mockInitRPCClient).toHaveBeenCalledWith("wss://localhost:8080");
      expect(result).toEqual({ ws: mockWs });
    });

    it("should dispatch server events from WS messages", async () => {
      const getListener = captureMessageListener();
      const { initBrowserBackend } = await import("../init");
      initBrowserBackend("wss://localhost:8080");
      getListener()({ data: '{"eventType":"TestEvent","payload":"test"}' });
      expect(mockServerEventHandler).toHaveBeenCalledWith(
        '{"eventType":"TestEvent","payload":"test"}',
      );
    });

    it("should silently ignore non-string, invalid JSON, and messages without eventType", async () => {
      const getListener = captureMessageListener();
      const { initBrowserBackend } = await import("../init");
      initBrowserBackend("wss://localhost:8080");
      const listener = getListener();
      expect(() => listener({ data: new ArrayBuffer(8) })).not.toThrow();
      expect(() => listener({ data: "{invalid json" })).not.toThrow();
      listener({ data: '{"type":"rpc-response","result":42}' });
      expect(mockServerEventHandler).not.toHaveBeenCalled();
    });
  });

  describe("initDesktopBackend", () => {
    it("should throw if EquoCommService is unavailable", async () => {
      const { initDesktopBackend } = await import("../init");
      // @ts-expect-error testing missing service
      window.EquoCommService = undefined;
      expect(() => initDesktopBackend()).toThrow(
        "Could not access EquoComm service. Aborting",
      );
    });

    it("should init transport, RPC client and register event handler", async () => {
      const { initDesktopBackend } = await import("../init");
      const mockOn = vi.fn();
      // @ts-expect-error mock EquoCommService
      window.EquoCommService = { on: mockOn, send: vi.fn() };
      initDesktopBackend();
      expect(mockInitRPCClientWithTransport).toHaveBeenCalledWith(
        expect.objectContaining({ actionId: "org.knime.ui.java.jsonrpc" }),
      );
      expect(mockOn).toHaveBeenCalledWith(
        "org.knime.ui.java.event",
        expect.any(Function),
        expect.any(Function),
      );
    });

    it("should dispatch desktop events via serverEventHandler", async () => {
      const { initDesktopBackend } = await import("../init");
      let capturedCallback: (event: unknown) => void = () => {};
      // @ts-expect-error mock EquoCommService
      window.EquoCommService = {
        on: vi.fn((id: string, cb: (event: unknown) => void) => {
          if (id === "org.knime.ui.java.event") {
            capturedCallback = cb;
          }
        }),
        send: vi.fn(),
      };
      initDesktopBackend();
      capturedCallback("test-event-data");
      expect(mockServerEventHandler).toHaveBeenCalledWith("test-event-data");
    });
  });
});
