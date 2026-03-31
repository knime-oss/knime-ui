import { describe, expect, it, vi } from "vitest";

import { hintUsageTracking } from "../trackUsage";

const { trackFn } = vi.hoisted(() => ({ trackFn: vi.fn() }));
vi.mock("@/services/analytics", () => ({
  useAnalytics: () => ({ track: trackFn }),
}));

describe("hints::trackUsage", () => {
  it("tracks onShow", () => {
    const hintId = "foo.bar";
    hintUsageTracking.onShow(hintId);

    expect(trackFn).toHaveBeenCalledWith({
      id: "hint_shown::autotrigger",
      payload: {
        hintId: "foo.bar",
      },
    });
  });

  it("tracks onDismiss", () => {
    const hintId = "foo.bar";
    hintUsageTracking.onDismiss(hintId);

    expect(trackFn).toHaveBeenCalledWith({
      id: "hint_closed::hint_button_",
      payload: {
        hintId: "foo.bar",
      },
    });
  });
});
