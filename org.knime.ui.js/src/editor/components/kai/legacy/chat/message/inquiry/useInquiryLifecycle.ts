import { type ComputedRef, computed, onMounted, onUnmounted, ref } from "vue";

import { useAIAssistantStore } from "@/store/ai/legacy/aiAssistant";
import type { InquiryResponsePayload } from "@/store/ai/types";

const COUNTDOWN_VISIBLE_THRESHOLD = 15;

type UseInquiryLifecycleParams = {
  /** Timeout in seconds as provided by the inquiry entity. */
  timeoutSeconds: number | undefined;
  /** Payload sent on user inaction (timeout or navigation away). */
  inactionPayload: InquiryResponsePayload;
};

type UseInquiryLifecycleReturn = {
  /** Empty string that turns into the remaining seconds, e.g. " (15)" once below threshold. */
  countdownSuffix: ComputedRef<string>;
  /** Respond to the inquiry at most once; subsequent calls are ignored. */
  respond: (payload: InquiryResponsePayload) => void;
};

/**
 * K-AI inquiries are necessarily ephemeral, and must be responded to within
 * the given time limit. This composable manages:
 * - kicking off the timer once the caller inquiry is mounted
 * - responding with the inaction payload on timeout or unmount
 * - only responding once by checking against race conditions
 */
export function useInquiryLifecycle({
  timeoutSeconds,
  inactionPayload,
}: UseInquiryLifecycleParams): UseInquiryLifecycleReturn {
  const aiAssistantStore = useAIAssistantStore();

  const hasResponded = ref(false);
  const remainingSeconds = ref(timeoutSeconds ?? 0);
  let intervalId: ReturnType<typeof setInterval> | undefined;

  const stopTimer = () => {
    if (intervalId !== undefined) {
      clearInterval(intervalId);
      intervalId = undefined;
    }
  };

  const respond = (payload: InquiryResponsePayload): void => {
    if (hasResponded.value) {
      return;
    }

    hasResponded.value = true;
    stopTimer();
    aiAssistantStore.respondToInquiry(payload);
  };

  const isCountdownVisible = computed(
    () =>
      remainingSeconds.value > 0 &&
      remainingSeconds.value <= COUNTDOWN_VISIBLE_THRESHOLD,
  );

  const countdownSuffix = computed(() =>
    isCountdownVisible.value ? ` (${remainingSeconds.value})` : "",
  );

  onMounted(() => {
    // Guard against undefined, 0, or invalid negative timeouts
    if (!timeoutSeconds || timeoutSeconds <= 0) {
      return;
    }

    intervalId = setInterval(() => {
      remainingSeconds.value -= 1;

      if (remainingSeconds.value <= 0) {
        respond(inactionPayload);
      }
    }, 1000);
  });

  onUnmounted(() => {
    respond(inactionPayload);
  });

  return {
    countdownSuffix,
    respond,
  };
}
