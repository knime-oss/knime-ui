/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  Client,
  RequestManager,
  WebSocketTransport,
} from "@open-rpc/client-js";

// -- Types --

export interface RPCClient {
  call(
    method: string,
    params: object | readonly unknown[] | undefined,
  ): Promise<any>;
}

type RPCTransport = ConstructorParameters<typeof RequestManager>[0][number];

// -- Client instance management --

let clientInstance: Client | null = null;

const getClient = () => {
  if (!clientInstance) {
    throw new Error("RPC client not initialized. Call initRPCClient first.");
  }
  return clientInstance;
};

// -- Initialization (WebSocket transport) --

// eslint-disable-next-line no-magic-numbers
const DEFAULT_TIMEOUT = 60 * 1000;

/**
 * Keep WS alive by sending heartbeats over the connection periodically. Otherwise
 * infrastructure closes the WS connection when idle.
 */
const setupActivityHeartbeat = (ws: WebSocket) => {
  // Move sending heartbeats to the worker thread because timers will be
  // throttled when the page is in the background.
  // see: https://developer.chrome.com/blog/timer-throttling-in-chrome-88/
  const activityWorker = new Worker(new URL("./activity", import.meta.url), {
    type: "module",
  });

  const startHeartbeat = () => {
    activityWorker.addEventListener("message", ({ data }) => {
      if (data?.type === "PING_COMPLETE") {
        consola.debug(
          "Sending Heartbeat to Websocket at: :>> ",
          new Date().toISOString(),
        );
        ws.send("");
      }
    });
    activityWorker.postMessage({ type: "PING_START" });
  };

  ws.addEventListener("open", () => {
    startHeartbeat();
  });

  ws.addEventListener("error", (event) => {
    consola.error("Websocket error :>> ", event);
  });

  ws.addEventListener("close", (event) => {
    consola.info("Websocket closed :>>", event);
    activityWorker.postMessage({ type: "PING_STOP" });
  });
};

/**
 * Creates a JSON-RPC client backed by a WebSocket connection and stores it
 * for use by {@link createRPCClient}.
 *
 * @param wsConnectionUri the WebSocket URL to connect to
 * @returns the raw WebSocket instance (e.g. for session-handler or server-event listeners)
 */
export const initRPCClient = (wsConnectionUri: string) => {
  const transport = new WebSocketTransport(wsConnectionUri);

  // Override the default timeout (5s) with a more generous 60s
  const originalSendData = transport.sendData.bind(transport);
  transport.sendData = (data, timeout = DEFAULT_TIMEOUT) =>
    originalSendData(data, timeout);

  const connection: WebSocket = transport.connection;
  setupActivityHeartbeat(connection);

  const requestManager = new RequestManager([transport]);
  clientInstance = new Client(requestManager);
  return { ws: connection };
};

/**
 * Initializes the JSON-RPC client with a custom transport (e.g. for desktop/Equo environments).
 *
 * @param transport any transport implementing the open-rpc IJSONRPCTransport interface
 */
export const initRPCClientWithTransport = (transport: RPCTransport) => {
  const requestManager = new RequestManager([transport]);
  clientInstance = new Client(requestManager);
};

// -- RPC client factory (used by generated API layers) --

const jsonRPCRequest = {
  jsonrpc: "2.0",
  id: 0,
} as const;

const isObject = (e: unknown): e is Exclude<object, any[]> =>
  e !== null && typeof e === "object" && !Array.isArray(e);

type JSONRPCErrorData = { data: unknown };

const isJSONRPCErrorWithData = (e: unknown): e is JSONRPCErrorData =>
  isObject(e) && "code" in e && typeof e.code === "number" && "data" in e;

/**
 * Creates an RPC client that forwards JSON-RPC calls over the shared client connection.
 */
export const createRPCClient = (): RPCClient => ({
  async call(method, params) {
    try {
      const response = await getClient().request({
        ...jsonRPCRequest,
        method,
        params,
      });

      consola.trace("RPC Client:: request", {
        request: jsonRPCRequest,
        method,
        params,
      });

      return response;
    } catch (error) {
      if (isJSONRPCErrorWithData(error)) {
        // Re-throw the structured error data (e.g. GatewayProblemDescription)
        // without logging — expected errors like TimeoutException are handled by callers.
        throw error.data;
      }

      consola.error("RPC Client:: Error RPC request", error);
      throw error;
    }
  },
});
