import { embeddingSDK } from "@knime/hub-features";
import { analyticsEvents } from "@knime/hub-features/analytics";

import { canvasRendererUtils } from "@/components/workflowEditor/util/canvasRenderer";

const noopTracker = analyticsEvents.init({
  context: { jobId: "" },
  sender: {
    // noop
    send: (...args: unknown[]) => {
      if (import.meta.env.DEV) {
        consola.trace("Analytics::DEV", ...args);
      }
    },
  },
});

type Context = { jobId: string };
type EventTracker = ReturnType<typeof analyticsEvents.init>;
let __tracker: EventTracker = noopTracker;

export const setupAnalyticsService = (context: Context) => {
  __tracker = analyticsEvents.init<Context>({
    context,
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
