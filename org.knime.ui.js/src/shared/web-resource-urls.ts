export type WebResourceContext = {
  jobId: string;
  restAPIBaseURL: string;
  httpResourceUri?: string;
};

export const buildUiExtensionResourceUrl = (
  context: WebResourceContext,
  path: string,
): string =>
  context.httpResourceUri
    ? `${context.httpResourceUri}/${path}`
    : `${context.restAPIBaseURL}/jobs/${context.jobId}/workflow/wizard/web-resources/${path}`;

export const buildNodeOutputResourceUrl = (
  context: WebResourceContext,
  resourceName: string,
): string =>
  encodeURI(
    context.httpResourceUri
      ? `${context.httpResourceUri}/output-resources/${resourceName}`
      : `${context.restAPIBaseURL}/jobs/${context.jobId}/output-resources/${resourceName}`,
  );
