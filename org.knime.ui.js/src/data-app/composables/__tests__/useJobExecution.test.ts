// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick } from "vue";
import { mount } from "@vue/test-utils";
import { createStore } from "vuex";

import { useJobExecution } from "../useJobExecution";

vi.mock("@knime/hub-features", () => ({
  embeddingSDK: {
    guest: {
      dispatchGenericEventToHost: vi.fn(),
    },
  },
}));

const { embeddingSDK } = await import("@knime/hub-features");

const PAGE_MOCK: {
  hasReport: boolean;
  hasPreviousPage: boolean;
  wizardExecutionState: string;
  wizardPageContent: string | null;
} = {
  hasReport: true,
  hasPreviousPage: false,
  wizardExecutionState: "EXECUTION_FINISHED",
  wizardPageContent: "some content",
};

const createTestStore = (page: typeof PAGE_MOCK | null = PAGE_MOCK) =>
  createStore({
    modules: {
      wizardExecution: {
        namespaced: true,
        state: () => ({ page, job: { id: "test-job" } }),
        getters: {
          isFinished: (state) =>
            [
              "EXECUTION_FINISHED",
              "EXECUTION_FAILED_WITH_CONTENT",
              "EXECUTION_FAILED",
              "NOT_EXECUTABLE",
              "EXECUTION_CANCELLED",
            ].includes(state.page?.wizardExecutionState),
          hasPreviousPage: (state) => Boolean(state.page?.hasPreviousPage),
          hasReport: (state) => Boolean(state.page?.hasReport),
        },
        mutations: {
          setPage: (state, page) => {
            state.page = page;
          },
        },
        actions: {
          clear: vi.fn(),
          clearPageContentErrorNotifications: vi.fn(),
        },
      },
    },
  });

const mountComposable = (store) => {
  let result;
  const TestComponent = defineComponent({
    setup() {
      result = useJobExecution();
      return { ...result };
    },
    // Render reactive state so store changes trigger onBeforeUpdate
    template: "<div>{{ isPageValid }}</div>",
  });
  const wrapper = mount(TestComponent, {
    global: { plugins: [store] },
  });
  return { result, wrapper, store };
};

describe("useJobExecution", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("isPageValid", () => {
    it("is valid when execution state is recognized", () => {
      const { result } = mountComposable(createTestStore());
      expect(result.isPageValid.value).toBe(true);
    });

    it("is valid during EXECUTING even without page content", () => {
      const { result } = mountComposable(
        createTestStore({
          ...PAGE_MOCK,
          wizardExecutionState: "EXECUTING",
          wizardPageContent: null,
        }),
      );
      expect(result.isPageValid.value).toBe(true);
    });

    it("is valid during STOPPING without page content", () => {
      const { result } = mountComposable(
        createTestStore({
          ...PAGE_MOCK,
          wizardExecutionState: "STOPPING_EXECUTION",
          wizardPageContent: null,
        }),
      );
      expect(result.isPageValid.value).toBe(true);
    });

    it("is invalid when page is null", () => {
      const { result } = mountComposable(createTestStore(null));
      expect(result.isPageValid.value).toBeFalsy();
    });

    // Note: The validity check (`wizardExecutionStates[state] !== "undefined"`)
    // compares against the string "undefined", not the typeof result. This means
    // unrecognized states are treated as valid (as long as page is set). This is
    // a known quirk documented in the implementation comment referencing the
    // refactoring spec.
    it("treats unrecognized execution state as valid (known quirk)", () => {
      const { result } = mountComposable(
        createTestStore({
          ...PAGE_MOCK,
          wizardExecutionState: "TOTALLY_UNKNOWN_STATE",
        }),
      );
      expect(result.isPageValid.value).toBeTruthy();
    });
  });

  describe("error handling", () => {
    it("does not dispatch notification when page is valid", () => {
      mountComposable(createTestStore());
      expect(
        embeddingSDK.guest.dispatchGenericEventToHost,
      ).not.toHaveBeenCalled();
    });

    it("dispatches error notification on beforeUpdate when page becomes invalid", async () => {
      const store = createTestStore();
      mountComposable(store);

      // Setting page to null makes isPageValid falsy
      store.commit("wizardExecution/setPage", null);
      await nextTick();
      await nextTick();

      expect(
        embeddingSDK.guest.dispatchGenericEventToHost,
      ).toHaveBeenCalledWith({
        kind: "showNotification",
        payload: {
          type: "error",
          message: expect.stringContaining("A problem occurred"),
        },
      });
    });

    it("does not dispatch error when page is executing without content", async () => {
      const store = createTestStore();
      mountComposable(store);

      store.commit("wizardExecution/setPage", {
        wizardExecutionState: "EXECUTING",
        wizardPageContent: null,
      });
      await nextTick();
      await nextTick();

      expect(
        embeddingSDK.guest.dispatchGenericEventToHost,
      ).not.toHaveBeenCalled();
    });
  });

  describe("lifecycle hooks", () => {
    it("dispatches clear actions on unmount", () => {
      const store = createTestStore();
      const dispatchSpy = vi.spyOn(store, "dispatch");
      const { wrapper } = mountComposable(store);

      wrapper.unmount();

      expect(dispatchSpy).toHaveBeenCalledWith(
        "wizardExecution/clear",
        "job-exec",
      );
      expect(dispatchSpy).toHaveBeenCalledWith(
        "wizardExecution/clearPageContentErrorNotifications",
      );
    });
  });
});
