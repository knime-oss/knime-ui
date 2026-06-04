import { embeddingSDK } from "@knime/hub-features";
import { analyticsEvents } from "@knime/hub-features/analytics";

import { canvasRendererUtils } from "@/components/workflowEditor/util/canvasRenderer";

const noopTracker = analyticsEvents.init({
  context: { eventSource: "editor", jobId: "" },
  sender: {
    // noop
    send: (...args: unknown[]) => {
      if (import.meta.env.DEV) {
        consola.trace("Analytics::DEV", ...args);
      }
    },
  },
});

type Context = { eventSource: "editor"; jobId: string };
let __tracker = noopTracker;

export const setupAnalyticsService = (
  context: Omit<Context, "eventSource">,
) => {
  __tracker = analyticsEvents.init<Context>({
    context: { ...context, eventSource: "editor" },
    sender: {
      send: ({ event }) => {
        if (canvasRendererUtils.isSVGRenderer()) {
          return;
        }

        embeddingSDK.guest.dispatchGenericEventToHost({
          kind: "analytics",
          payload: event,
        });
      },
    },
  });
};

export const useAnalytics = () => __tracker;
