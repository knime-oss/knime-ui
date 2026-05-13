import { describe, expect, it, vi } from "vitest";

import { hintUsageTracking } from "../trackUsage";

const { hintShown, hintClosed } = vi.hoisted(() => ({
  hintShown: vi.fn(),
  hintClosed: vi.fn(),
}));
vi.mock("@/services/analytics", () => ({
  useAnalytics: () => ({ hintShown, hintClosed }),
}));

describe("hints::trackUsage", () => {
  it("tracks onShow", () => {
    const hintId = "foo.bar";
    hintUsageTracking.onShow(hintId);

    expect(hintShown).toHaveBeenCalledWith({
      hintId: "foo.bar",
    });
  });

  it("tracks onDismiss", () => {
    const hintId = "foo.bar";
    hintUsageTracking.onDismiss(hintId);

    expect(hintClosed).toHaveBeenCalledWith({
      hintId: "foo.bar",
    });
  });
});
