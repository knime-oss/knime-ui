import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequest = vi.fn();

vi.mock("@open-rpc/client-js", () => {
  const Client = vi.fn(function (this: any) {
    this.request = mockRequest;
  });
  // eslint-disable-next-line no-empty-function
  const RequestManager = vi.fn(function (this: any) {});
  const WebSocketTransport = vi.fn();
  return { Client, RequestManager, WebSocketTransport };
});

describe("createRPCClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const setup = async () => {
    const mod = await import("../index");
    mod.initRPCClientWithTransport({} as any);
    return mod;
  };

  describe("call()", () => {
    it("should forward to client.request()", async () => {
      const { createRPCClient } = await setup();

      mockRequest.mockResolvedValue({ result: "success" });

      const rpcClient = createRPCClient();
      await rpcClient.call("TestService.testMethod", { param: "value" });

      expect(mockRequest).toHaveBeenCalledWith({
        jsonrpc: "2.0",
        id: 0,
        method: "TestService.testMethod",
        params: { param: "value" },
      });
    });

    it("should wrap params in JSON-RPC envelope", async () => {
      const { createRPCClient } = await setup();

      mockRequest.mockResolvedValue({ result: "success" });

      const rpcClient = createRPCClient();
      await rpcClient.call("Service.method", { a: 1, b: 2 });

      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          jsonrpc: "2.0",
          id: 0,
          method: "Service.method",
          params: { a: 1, b: 2 },
        }),
      );
    });

    it("should unwrap JSONRPC error with data field", async () => {
      const { createRPCClient } = await setup();

      const errorData = { message: "Internal error", code: 500 };
      mockRequest.mockRejectedValue({
        code: -32603,
        message: "Internal error",
        data: errorData,
      });

      const rpcClient = createRPCClient();

      await expect(rpcClient.call("Service.method", {})).rejects.toEqual(
        errorData,
      );
    });

    it("should re-throw non-JSONRPC errors", async () => {
      const { createRPCClient } = await setup();

      const networkError = new Error("Network failure");
      mockRequest.mockRejectedValue(networkError);

      const rpcClient = createRPCClient();

      await expect(rpcClient.call("Service.method", {})).rejects.toThrow(
        "Network failure",
      );
    });

    it("should return response on success", async () => {
      const { createRPCClient } = await setup();

      const result = { data: "test" };
      mockRequest.mockResolvedValue(result);

      const rpcClient = createRPCClient();
      const response = await rpcClient.call("Service.method", {});

      expect(response).toEqual(result);
    });
  });
});
