import { embeddingSDK } from "@knime/hub-features";

let didOpenWSConnection = false;

const RECONNECT_DELAY_MS = 2000;
const CONNECTION_LOSS_KEY = "network-connection-lost";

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
