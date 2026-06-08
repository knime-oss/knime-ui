export type WebResourceContext = {
  jobId: string;
  restAPIBaseURL: string;
  httpResourceUri?: string;
};

/** Removes one or more trailing slashes from a URL. */
const stripTrailingSlashes = (url: string): string => url.replace(/\/+$/, "");

/**
 * The base URL that UI-extension resource paths are appended to. Has no trailing
 * slash: callers append a (leading-slash-prefixed) path themselves, so a trailing
 * slash here would produce a double slash that the resource server can reject.
 * Inputs are normalized so the invariant holds even if the embedding context
 * provides a trailing slash.
 */
export const buildUiExtensionResourceBaseUrl = (
  context: WebResourceContext,
): string =>
  context.httpResourceUri
    ? stripTrailingSlashes(context.httpResourceUri)
    : `${stripTrailingSlashes(context.restAPIBaseURL)}/jobs/${
        context.jobId
      }/workflow/wizard/web-resources`;

export const buildUiExtensionResourceUrl = (
  context: WebResourceContext,
  path: string,
): string => `${buildUiExtensionResourceBaseUrl(context)}/${path}`;

export const buildNodeOutputResourceUrl = (
  context: WebResourceContext,
  resourceName: string,
): string =>
  encodeURI(
    context.httpResourceUri
      ? `${context.httpResourceUri}/output-resources/${resourceName}`
      : `${context.restAPIBaseURL}/jobs/${context.jobId}/output-resources/${resourceName}`,
  );
