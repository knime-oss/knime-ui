import {
  type WebResourceContext,
  buildNodeOutputResourceUrl,
  buildUiExtensionResourceUrl,
  buildUploadResourceUrl,
} from "@shared/web-resource-urls";

import { runInEnvironment } from "@/environment";

let __context: WebResourceContext;

/**
 * Set the context required to resolve locations on the browser environment.
 * This is *NOT* required/used in the desktop AP
 */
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

const uiExtensionResource = (path: string, baseUrl?: string): string => {
  consola.trace("Resolving UI Extension resource: ", { path, baseUrl });

  if (import.meta.env.DEV && import.meta.env.KNIME_BROWSER_DEV_HTTP_URL) {
    const url = import.meta.env.KNIME_BROWSER_DEV_HTTP_URL;
    return `${url}/${path}`;
  }

  return runInEnvironment({
    DESKTOP: () => `${baseUrl}${path}`,

    BROWSER: () => {
      if (!__context) {
        logNoContextFound("uiExtensionResource", { path });
        return "";
      }

      return buildUiExtensionResourceUrl(__context, path);
    },
  });
};

const nodeOutputResource = (resourceName: string) => {
  return runInEnvironment({
    DESKTOP: () => {
      // TODO: NXT-4494 Not supported for desktop AP
      consola.warn(
        "[nodeOutputResource]: Not supported for Desktop AP yet (see NXT-4494)",
        { resourceName },
      );

      return "";
    },

    BROWSER: () => {
      if (!__context) {
        logNoContextFound("nodeOutputResource", { resourceName });
        return "";
      }

      return buildNodeOutputResourceUrl(__context, resourceName);
    },
  });
};

const hintAsset = (url: string) => {
  return runInEnvironment({
    DESKTOP: () => {
      throw new Error(
        "Implementation error: this function is only usable in the BROWSER environment",
      );
    },

    BROWSER: () => {
      if (!__context) {
        logNoContextFound("uiExtensionResourceLocation", { url });
        return "";
      }

      const ASSET_PATH = "org/knime/ui/js";
      const withLeadingSlash = url.startsWith("/") ? url : `/${url}`;
      const path = `${ASSET_PATH}${withLeadingSlash}`;
      return buildUiExtensionResourceUrl(__context, path);
    },
  });
};

const uploadResource = (resourceName: string) => {
  return runInEnvironment({
    DESKTOP: () => {
      consola.warn(
        "[uploadResource]: Not supported for Desktop AP yet (see NXT-4494)",
      );
      return "";
    },

    BROWSER: () => {
      if (!__context) {
        logNoContextFound("uploadResource", { resourceName });
        return "";
      }

      return buildUploadResourceUrl(__context, resourceName);
    },
  });
};

export const webResourceLocation = {
  setContext,
  uiExtensionResource,
  nodeOutputResource,
  hintAsset,
  uploadResource,
};
