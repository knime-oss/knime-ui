import {
  type WebResourceContext,
  buildLegacyReportUrl,
  buildNodeOutputResourceUrl,
  buildUiExtensionResourceBaseUrl,
  buildUiExtensionResourceUrl,
  buildUploadResourceUrl,
} from "@shared/web-resource-urls";

let __context: WebResourceContext;

const setContext = (value: WebResourceContext) => {
  if (__context) {
    consola.error("Context cannot be re-initialized");
    return;
  }

  __context = value;
};

const logNoContextFound = (scope: string, payload: unknown) =>
  consola.error(
    `[${scope}]: Tried to resolve location but context is not initialized`,
    payload,
  );

const uiExtensionResource = (path: string): string => {
  consola.trace("Resolving UI Extension resource: ", { path });

  if (import.meta.env.DEV && import.meta.env.KNIME_BROWSER_DEV_HTTP_URL) {
    return `${import.meta.env.KNIME_BROWSER_DEV_HTTP_URL}/${path}`;
  }

  if (!__context) {
    logNoContextFound("uiExtensionResource", { path });
    return "";
  }

  return buildUiExtensionResourceUrl(__context, path);
};

/**
 * The base URL that resource paths are appended to (no trailing slash).
 * @see buildUiExtensionResourceBaseUrl
 */
const uiExtensionResourceBaseUrl = (): string => {
  if (import.meta.env.DEV && import.meta.env.KNIME_BROWSER_DEV_HTTP_URL) {
    return import.meta.env.KNIME_BROWSER_DEV_HTTP_URL;
  }

  if (!__context) {
    logNoContextFound("uiExtensionResourceBaseUrl", {});
    return "";
  }

  return buildUiExtensionResourceBaseUrl(__context);
};

const nodeOutputResource = (resourceName: string): string => {
  if (!__context) {
    logNoContextFound("nodeOutputResource", { resourceName });
    return "";
  }

  return buildNodeOutputResourceUrl(__context, resourceName);
};

const legacyReport = (format: string): string => {
  if (!__context) {
    logNoContextFound("legacyReport", { format });
    return "";
  }

  return buildLegacyReportUrl(__context, format);
};

const uploadResource = (resourceName: string): string => {
  if (!__context) {
    logNoContextFound("uploadResource", { resourceName });
    return "";
  }

  return buildUploadResourceUrl(__context, resourceName);
};

export const webResourceLocation = {
  setContext,
  uiExtensionResource,
  uiExtensionResourceBaseUrl,
  nodeOutputResource,
  legacyReport,
  uploadResource,
};
