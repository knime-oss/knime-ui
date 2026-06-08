// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@knime/hub-features", () => ({
  embeddingSDK: {
    guest: {
      dispatchGenericEventToHost: vi.fn(),
      sendEmbeddingFailureMessage: vi.fn(),
    },
  },
}));

// Keep in sync with knime-hub-websocket-proxy CloseSessionEnded.
const WS_CLOSE_SESSION_ENDED = 4001;

/**
 * Minimal WebSocket stub that records listeners so tests can drive the
 * "open"/"close" events the sessionHandler attaches to.
 */
const createWsStub = () => {
  const listeners: Record<string, Array<(event: any) => void>> = {};
  return {
    addEventListener: (type: string, cb: (event: any) => void) => {
      (listeners[type] ??= []).push(cb);
    },
    emit: (type: string, event: any = {}) => {
      (listeners[type] ?? []).forEach((cb) => cb(event));
    },
  };
};

// The sessionHandler keeps module-level connection state, so each test loads a
// fresh copy (and a fresh embeddingSDK mock) via resetModules.
const loadSessionHandler = async () => {
  vi.resetModules();
  const { embeddingSDK } = await import("@knime/hub-features");
  const { sessionHandler } = await import("..");
  return { embeddingSDK, sessionHandler };
};

describe("data-app sessionHandler", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("suppresses the toast and reload when the session was ended (cancel)", async () => {
    const { embeddingSDK, sessionHandler } = await loadSessionHandler();
    const ws = createWsStub();
    sessionHandler.init(ws as unknown as WebSocket);

    ws.emit("open");
    ws.emit("close", { code: WS_CLOSE_SESSION_ENDED });

    expect(
      embeddingSDK.guest.dispatchGenericEventToHost,
    ).not.toHaveBeenCalled();

    vi.advanceTimersByTime(5000);
    expect(
      embeddingSDK.guest.dispatchGenericEventToHost,
    ).not.toHaveBeenCalled();
  });

  it("shows the connection-lost toast and reloads on an unexpected close", async () => {
    const { embeddingSDK, sessionHandler } = await loadSessionHandler();
    const ws = createWsStub();
    sessionHandler.init(ws as unknown as WebSocket);

    ws.emit("open");
    ws.emit("close", { code: 1006 });

    expect(embeddingSDK.guest.dispatchGenericEventToHost).toHaveBeenCalledWith({
      kind: "showNotification",
      payload: {
        type: "error",
        message: "Connection lost. Reconnecting...",
      },
    });

    vi.advanceTimersByTime(2000);
    expect(embeddingSDK.guest.dispatchGenericEventToHost).toHaveBeenCalledWith({
      kind: "hostNavigationRequest",
      payload: { intent: "reload" },
    });
  });

  it("reports an embedding failure when the connection never opened", async () => {
    const { embeddingSDK, sessionHandler } = await loadSessionHandler();
    const ws = createWsStub();
    sessionHandler.init(ws as unknown as WebSocket);

    ws.emit("close", { code: 1006 });

    expect(
      embeddingSDK.guest.sendEmbeddingFailureMessage,
    ).toHaveBeenCalledOnce();
    expect(
      embeddingSDK.guest.dispatchGenericEventToHost,
    ).not.toHaveBeenCalled();
  });
});
