import { initRPCClient, initRPCClientWithTransport } from "@shared/rpc-client";

import { serverEventHandler } from "./events/server-events";
import { DesktopAPTransport } from "./gateway-api/DesktopAPTransport";

const JSON_RPC_ACTION_ID = "org.knime.ui.java.jsonrpc";
const JAVA_EVENT_ACTION_ID = "org.knime.ui.java.event";

const setupBrowserServerEventListener = (ws: WebSocket) => {
  ws.addEventListener("message", (message: { data: unknown }) => {
    const { data } = message;
    if (typeof data !== "string") {
      return;
    }

    try {
      const parsed = JSON.parse(data);
      if (parsed.eventType) {
        serverEventHandler(data);
      }
    } catch (error) {
      consola.error("init: Failed to parse websocket message", { error });
    }
  });
};

const setupDesktopServerEventListener = () => {
  window.EquoCommService.on(
    JAVA_EVENT_ACTION_ID,
    (event) => serverEventHandler(event),
    (error) => consola.error(error),
  );
};

/**
 * Initialize the browser backend.
 * Sets up WebSocket RPC transport, heartbeat, and server-event listener.
 */
export const initBrowserBackend = (
  wsConnectionUri: string,
): { ws: WebSocket } => {
  const { ws } = initRPCClient(wsConnectionUri);
  setupBrowserServerEventListener(ws);
  return { ws };
};

/**
 * Initialize the desktop backend.
 * Sets up EquoComm RPC transport and server-event listener.
 */
export const initDesktopBackend = () => {
  if (!window.EquoCommService) {
    const ERROR_MSG = "Could not access EquoComm service. Aborting";
    consola.error(ERROR_MSG);
    throw new Error(ERROR_MSG);
  }

  const transport = new DesktopAPTransport(JSON_RPC_ACTION_ID);
  initRPCClientWithTransport(transport);
  setupDesktopServerEventListener();
};
