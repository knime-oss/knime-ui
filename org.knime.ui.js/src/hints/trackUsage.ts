import { useAnalytics } from "@/services/analytics";

export const hintUsageTracking = {
  onShow: (hintId: string) => {
    useAnalytics().track({
      id: "hint_shown::autotrigger",
      payload: { hintId },
    });
  },
  onDismiss: (hintId: string) => {
    useAnalytics().track({
      id: "hint_closed::hint_button_",
      payload: { hintId },
    });
  },
};
