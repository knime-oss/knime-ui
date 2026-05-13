import { useAnalytics } from "@/services/analytics";

export const hintUsageTracking = {
  onShow: (hintId: string) => {
    useAnalytics().hintShown({ hintId });
  },
  onDismiss: (hintId: string) => {
    useAnalytics().hintClosed({ hintId });
  },
};
