import type { RPCClient } from "@shared/rpc-client";

export interface Configuration {
  createRPCClient: () => RPCClient;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  registerEventHandlers?: (handlers: Record<string, any>) => void;
  postProcessCommandResponse?: <T>(response: Promise<T>) => Promise<T>;
}
