import { embeddingSDK } from "@knime/hub-features";

let didOpenWSConnection = false;

const RECONNECT_DELAY_MS = 2000;
const CONNECTION_LOSS_KEY = "network-connection-lost";

// Mirrors knime-hub-websocket-proxy CloseSessionEnded (4001): the session was
// deliberately ended server-side because the job/connection was removed (e.g.
// the user cancelled the job). This is an intentional teardown, not a
// connection loss.
const WS_CLOSE_SESSION_ENDED = 4001;

const handleNetworkLoss = () => {
  window.addEventListener("offline", () => {
    embeddingSDK.guest.dispatchGenericEventToHost({
      kind: "showNotification",
      payload: {
        type: "error",
        deduplicationKey: CONNECTION_LOSS_KEY,
        message:
          "Connection lost. Check your internet connection and refresh the page.",
      },
    });
  });

  window.addEventListener("online", () => {
    embeddingSDK.guest.dispatchGenericEventToHost({
      kind: "clearNotification",
      payload: { deduplicationKey: CONNECTION_LOSS_KEY },
    });
    embeddingSDK.guest.dispatchGenericEventToHost({
      kind: "showNotification",
      payload: {
        type: "success",
        message: "Connection restored",
      },
    });
  });
};

const handleConnectionChanges = (ws: WebSocket) => {
  ws.addEventListener("open", () => {
    didOpenWSConnection = true;
  });

  ws.addEventListener("close", (wsCloseEvent) => {
    consola.error("Websocket closed: ", wsCloseEvent);

    if (wsCloseEvent.code === WS_CLOSE_SESSION_ENDED) {
      // The session was intentionally ended (e.g. user cancel); the CANCELLED
      // page is already shown. Do not show a "connection lost" toast or reload.
      return;
    }

    if (didOpenWSConnection) {
      embeddingSDK.guest.dispatchGenericEventToHost({
        kind: "showNotification",
        payload: {
          type: "error",
          message: "Connection lost. Reconnecting...",
        },
      });
      setTimeout(() => {
        embeddingSDK.guest.dispatchGenericEventToHost({
          kind: "hostNavigationRequest",
          payload: { intent: "reload" },
        });
      }, RECONNECT_DELAY_MS);
    } else {
      embeddingSDK.guest.sendEmbeddingFailureMessage(
        new Error("Websocket connection could not be established"),
      );
    }
  });
};

export const sessionHandler = {
  init: (ws: WebSocket) => {
    handleConnectionChanges(ws);
    handleNetworkLoss();
  },
};
