import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import type { InquiryResponsePayload } from "@/store/ai/types";
import { mockStores } from "@/test/utils/mockStores";
import { mountComposable } from "@/test/utils/mountComposable";
import { useInquiryLifecycle } from "../useInquiryLifecycle";

const INACTION_PAYLOAD: InquiryResponsePayload = {
  chainType: "build",
  selectedOptionIds: [],
};

const CUSTOM_PAYLOAD: InquiryResponsePayload = {
  chainType: "build",
  selectedOptionIds: ["opt-a"],
};

const mountLifecycle = (
  timeoutSeconds: number | undefined,
  inactionPayload: InquiryResponsePayload = INACTION_PAYLOAD,
) => {
  const mockedStores = mockStores();
  const { getComposableResult, lifeCycle } = mountComposable({
    composable: useInquiryLifecycle,
    composableProps: { timeoutSeconds, inactionPayload },
    mockedStores,
  });
  return { exposed: getComposableResult(), lifeCycle, mockedStores };
};

describe("useInquiryLifecycle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("countdown", () => {
    it("returns empty suffix when more than 15 seconds remain", () => {
      const { exposed, lifeCycle } = mountLifecycle(60);
      expect(exposed.countdownSuffix.value).toBe("");
      lifeCycle.unmount();
    });

    it("returns suffix with remaining seconds in the final 15 seconds", async () => {
      const { exposed, lifeCycle } = mountLifecycle(20);

      vi.advanceTimersByTime(5000);
      await nextTick();

      expect(exposed.countdownSuffix.value).toBe(" (15)");
      lifeCycle.unmount();
    });

    it("decrements the suffix every second", async () => {
      const { exposed, lifeCycle } = mountLifecycle(5);

      vi.advanceTimersByTime(2000);
      await nextTick();

      expect(exposed.countdownSuffix.value).toBe(" (3)");
      lifeCycle.unmount();
    });

    it("returns empty suffix when countdown reaches 0", async () => {
      const { exposed } = mountLifecycle(1);

      vi.advanceTimersByTime(1000);
      await nextTick();

      expect(exposed.countdownSuffix.value).toBe("");
    });
  });

  describe("timeout", () => {
    it("responds with inactionPayload when the countdown reaches zero", async () => {
      const { mockedStores } = mountLifecycle(3);

      vi.advanceTimersByTime(3000);
      await nextTick();

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledExactlyOnceWith(INACTION_PAYLOAD);
    });

    it("does not respond before the countdown reaches zero", () => {
      const { lifeCycle, mockedStores } = mountLifecycle(5);

      vi.advanceTimersByTime(4000);

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();
      lifeCycle.unmount();
    });
  });

  describe("respond guard", () => {
    it("prevents double responses", () => {
      const { exposed, lifeCycle, mockedStores } = mountLifecycle(60);

      exposed.respond(CUSTOM_PAYLOAD);
      exposed.respond(INACTION_PAYLOAD);

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledExactlyOnceWith(CUSTOM_PAYLOAD);
      lifeCycle.unmount();
    });

    it("prevents timeout after user responds", async () => {
      const { exposed, mockedStores } = mountLifecycle(3);

      exposed.respond(CUSTOM_PAYLOAD);

      vi.advanceTimersByTime(3000);
      await nextTick();

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledExactlyOnceWith(CUSTOM_PAYLOAD);
    });

    it("prevents unmount callback after user responds", () => {
      const { exposed, lifeCycle, mockedStores } = mountLifecycle(60);

      exposed.respond(CUSTOM_PAYLOAD);
      lifeCycle.unmount();

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledExactlyOnceWith(CUSTOM_PAYLOAD);
    });
  });

  describe("unmount", () => {
    it("responds with inactionPayload on unmount when not yet responded", () => {
      const { lifeCycle, mockedStores } = mountLifecycle(60);

      lifeCycle.unmount();

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledExactlyOnceWith(INACTION_PAYLOAD);
    });

    it("does not respond on unmount after timeout already fired", async () => {
      const { lifeCycle, mockedStores } = mountLifecycle(1);

      vi.advanceTimersByTime(1000);
      await nextTick();

      lifeCycle.unmount();

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledOnce();
    });
  });

  describe("edge cases", () => {
    it("does not start a timer when timeoutSeconds is undefined", () => {
      const { lifeCycle, mockedStores } = mountLifecycle(undefined);

      vi.advanceTimersByTime(120_000);

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();
      lifeCycle.unmount();
    });

    it("does not start a timer when timeoutSeconds is 0", () => {
      const { lifeCycle, mockedStores } = mountLifecycle(0);

      vi.advanceTimersByTime(120_000);

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();
      lifeCycle.unmount();
    });

    it("does not start a timer when timeoutSeconds is negative", () => {
      const { lifeCycle, mockedStores } = mountLifecycle(-5);

      vi.advanceTimersByTime(120_000);

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();
      lifeCycle.unmount();
    });

    it("returns empty suffix when timeoutSeconds is undefined", () => {
      const { exposed, lifeCycle } = mountLifecycle(undefined);
      expect(exposed.countdownSuffix.value).toBe("");
      lifeCycle.unmount();
    });
  });
});
