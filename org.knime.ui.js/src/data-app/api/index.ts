import { createRPCClient } from "@shared/rpc-client";

import { createAPI } from "./gateway-api/generated-api";

export const API = {
  ...createAPI({ createRPCClient }),
};
