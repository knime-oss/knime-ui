import { createRPCClient } from "@shared/rpc-client";

import { waitForPatch } from "../events/event-syncer";
import { registerEventHandler } from "../events/server-events";

import { createAPI } from "./generated-api";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const postProcessCommandResponse = async (commandCall: Promise<any>) => {
  const response = await commandCall;
  if (!response || !response.snapshotId) {
    return Promise.resolve(response);
  }

  await waitForPatch(response.snapshotId);
  return response;
};

export const gateway = createAPI({
  postProcessCommandResponse,
  createRPCClient,
  registerEventHandlers(handlers) {
    Object.entries(handlers).forEach(([eventName, eventHandler]) => {
      registerEventHandler(eventName, eventHandler);
    });
  },
});

// TODO(AP-22380): Remove this. This is part of a temporary solution in the UIExtensionApiLayer of the node configuration for enabling nested UIExtensions.
export const gatewayRpcClient = createRPCClient();
