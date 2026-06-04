import { type EmbeddingContext, embeddingSDK } from "@knime/hub-features";
import { API_BASE_URL } from "@knime/hub-features/http-client";

const DEV_JOB_ID = "11111111-1111-1111-1111-111111111111";

export const waitForEmbeddingContext = async (): Promise<EmbeddingContext> => {
  if (import.meta.env.PROD) {
    return embeddingSDK.guest.waitForContext();
  }

  const mockContext = (): EmbeddingContext => ({
    wsConnectionUri: import.meta.env.KNIME_BROWSER_DEV_WS_URL ?? "",
    httpResourceUri: import.meta.env.KNIME_BROWSER_DEV_HTTP_URL,
    restApiBaseUrl: API_BASE_URL,
    jobId: DEV_JOB_ID,
  });

  const isBrowserEmbeddedDevMode =
    import.meta.env.KNIME_BROWSER_DEV_MODE_EMBEDDED === "true";

  if (isBrowserEmbeddedDevMode) {
    const context = await embeddingSDK.guest.waitForContext();
    return {
      ...context,
      wsConnectionUri:
        import.meta.env.KNIME_BROWSER_DEV_WS_URL ?? context.wsConnectionUri,
      httpResourceUri:
        import.meta.env.KNIME_BROWSER_DEV_HTTP_URL ?? context.httpResourceUri,
    };
  }

  const context = mockContext();
  embeddingSDK.guest.setContext(context);
  return context;
};
