import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

import type { APILayerDirtyState } from "@knime/ui-extension-renderer/api";

import { Node, NodeState } from "@/api/gateway-api/generated-api";
import { UnsavedChangesAction } from "@/composables/confirmDialogs/useUnsavedChangesDialog";
import { runInEnvironment } from "@/environment";
import { useExecutionStore } from "@/store/workflow/execution";
import {
  createComponentNode,
  createNativeNode,
  createWorkflow,
} from "@/test/factories";
import { mockStores } from "@/test/utils/mockStores";

vi.mock("@/environment");

const { trackFn, kdsModalAskConfirmation } = vi.hoisted(() => ({
  trackFn: vi.fn(),
  kdsModalAskConfirmation: vi.fn(),
}));

vi.mock("@/services/analytics", () => ({
  useAnalytics: () => ({ track: trackFn }),
}));

vi.mock("@knime/kds-components", async () => ({
  ...(await vi.importActual("@knime/kds-components")),
  useKdsDynamicModal: () => ({ askConfirmation: kdsModalAskConfirmation }),
}));

const useUnsavedChangesDialogMock = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ action: UnsavedChangesAction.CANCEL })),
);
vi.mock(
  import("@/composables/confirmDialogs/useUnsavedChangesDialog"),
  async (importOriginal) => {
    const mod = await importOriginal();
    return { ...mod, useUnsavedChangesDialog: useUnsavedChangesDialogMock };
  },
);

describe("nodeConfiguration", () => {
  const configuredEmbeddableNode = createNativeNode({
    id: "root:1",
    dialogType: Node.DialogTypeEnum.Web,
    state: { executionState: NodeState.ExecutionStateEnum.CONFIGURED },
  });

  const executedEmbeddableNode = createNativeNode({
    id: "root:2",
    dialogType: Node.DialogTypeEnum.Web,
    state: { executionState: NodeState.ExecutionStateEnum.EXECUTED },
    allowedActions: { canReset: false },
  });

  const executingEmbeddable = createNativeNode({
    id: "root:3",
    dialogType: Node.DialogTypeEnum.Web,
    state: { executionState: NodeState.ExecutionStateEnum.EXECUTING },
    allowedActions: { canReset: false },
  });

  const nonEmbeddableNode = createNativeNode({
    id: "root:4",
    dialogType: Node.DialogTypeEnum.Swing,
  });

  const embeddableComponent = createComponentNode({
    id: "root:5",
    dialogType: Node.DialogTypeEnum.Web,
  });

  const nonEmbeddableComponent = createComponentNode({
    id: "root:6",
    dialogType: Node.DialogTypeEnum.Swing,
  });

  afterEach(() => {
    // @ts-expect-error
    runInEnvironment.mockClear();
  });

  const loadStore = (isWritableWorkflow: boolean = true) => {
    // const testingPinia = createTestingPinia({
    //   stubActions: false,
    //   createSpy: vi.fn,
    // });

    // const workflowStore = useWorkflowStore(testingPinia);
    const mockedStores = mockStores();

    // @ts-expect-error
    mockedStores.workflowStore.isWritable = isWritableWorkflow;
    // @ts-expect-error
    mockedStores.workflowStore.executeNodes = () => {};

    // const uiControlStore = useUIControlsStore(testingPinia);
    mockedStores.uiControlsStore.canConfigureNodes = true;

    // const nodeConfiguration = useNodeConfigurationStore(testingPinia);

    const workflow = createWorkflow({
      nodes: {
        [configuredEmbeddableNode.id]: configuredEmbeddableNode,
        [executedEmbeddableNode.id]: executedEmbeddableNode,
        [nonEmbeddableNode.id]: nonEmbeddableNode,
        [embeddableComponent.id]: embeddableComponent,
        [executingEmbeddable.id]: executingEmbeddable,
        [nonEmbeddableComponent.id]: nonEmbeddableComponent,
      },
    });

    mockedStores.workflowStore.setActiveWorkflow(workflow);

    // const selectionStore = useSelectionStore(testingPinia);

    return { ...mockedStores };
  };

  it("should handle `applySettings`", async () => {
    const { nodeConfigurationStore, testingPinia } = loadStore();
    const executionStore = useExecutionStore(testingPinia);

    const dispatcher = vi.fn();
    nodeConfigurationStore.setPushEventDispatcher(dispatcher);

    const done = vi.fn();

    const dirtyState = {
      apply: "configured",
      view: "configured",
    } satisfies APILayerDirtyState;
    nodeConfigurationStore.setDirtyState(dirtyState);
    expect(nodeConfigurationStore.activeNodeViewNeedsExecution).toBe(false);

    nodeConfigurationStore
      .applySettings({
        nodeId: "root:1",
        execute: true,
      })
      .then(done);

    await flushPromises();

    expect(done).not.toHaveBeenCalled();

    nodeConfigurationStore.setApplyComplete(true);

    await flushPromises();

    expect(nodeConfigurationStore.activeNodeViewNeedsExecution).toBe(true);
    expect(done).toHaveBeenCalledWith(true);
    expect(executionStore.executeNodes).toHaveBeenCalledWith(["root:1"]);
  });

  describe("autoApplySettings [DESKTOP]", () => {
    const dirtyState = {
      apply: "configured",
      view: "configured",
    } satisfies APILayerDirtyState;

    beforeEach(() => {
      // @ts-expect-error
      // eslint-disable-next-line new-cap
      runInEnvironment.mockImplementation((matcher) => matcher.DESKTOP?.());
    });

    afterEach(vi.restoreAllMocks);

    it("should handle accepting apply settings prompt", async () => {
      const { nodeConfigurationStore, selectionStore } = loadStore();

      useUnsavedChangesDialogMock.mockResolvedValue({
        action: UnsavedChangesAction.SAVE,
      });
      await useUnsavedChangesDialogMock();

      selectionStore.deselectAllObjects([configuredEmbeddableNode.id]);
      nodeConfigurationStore.setDirtyState(dirtyState);

      const done = vi.fn();

      nodeConfigurationStore.autoApplySettings().then(done);
      await flushPromises();

      expect(done).not.toHaveBeenCalled();

      // emulate settings getting applied
      nodeConfigurationStore.setApplyComplete(true);
      await flushPromises();

      expect(done).toHaveBeenCalledWith({ didPrompt: true, canContinue: true });

      expect(nodeConfigurationStore.applySettings).toHaveBeenCalled();
    });

    it("should handle discarding apply settings prompt", async () => {
      const { nodeConfigurationStore, selectionStore } = loadStore();

      useUnsavedChangesDialogMock.mockResolvedValue({
        action: UnsavedChangesAction.DISCARD,
      });
      await useUnsavedChangesDialogMock();

      selectionStore.selectNodes([configuredEmbeddableNode.id]);
      await flushPromises();
      nodeConfigurationStore.setLatestPublishedData({
        projectId: "",
        nodeId: "",
        workflowId: "",
        data: "foo",
      });
      nodeConfigurationStore.setDirtyState(dirtyState);

      const done = vi.fn();

      expect(nodeConfigurationStore.latestPublishedData).not.toBeNull();
      nodeConfigurationStore.autoApplySettings().then(done);

      await flushPromises();

      expect(done).toHaveBeenCalledWith({ didPrompt: true, canContinue: true });
      expect(selectionStore.selectedNodeIds).toStrictEqual([
        configuredEmbeddableNode.id,
      ]);

      expect(nodeConfigurationStore.latestPublishedData).toBeNull();
      expect(nodeConfigurationStore.applySettings).not.toHaveBeenCalled();
    });

    it("should handle cancelling apply settings prompt", async () => {
      const { nodeConfigurationStore, selectionStore } = loadStore();

      useUnsavedChangesDialogMock.mockResolvedValue({
        action: UnsavedChangesAction.CANCEL,
      });
      await useUnsavedChangesDialogMock();

      selectionStore.selectNodes([configuredEmbeddableNode.id]);
      await flushPromises();
      nodeConfigurationStore.setDirtyState(dirtyState);

      const done = vi.fn();

      nodeConfigurationStore.autoApplySettings().then(done);

      await flushPromises();

      expect(done).toHaveBeenCalledWith({
        didPrompt: true,
        canContinue: false,
      });
      expect(selectionStore.selectedNodeIds).toStrictEqual([
        configuredEmbeddableNode.id,
      ]);

      expect(nodeConfigurationStore.applySettings).not.toHaveBeenCalled();
    });
  });

  describe("autoApplySettings [BROWSER]", () => {
    const dirtyState = {
      apply: "configured",
      view: "configured",
    } satisfies APILayerDirtyState;

    beforeEach(() => {
      // @ts-expect-error
      // eslint-disable-next-line new-cap
      runInEnvironment.mockImplementation((matcher) => matcher.BROWSER?.());
    });

    it("handles auto apply (apply success)", async () => {
      const { nodeConfigurationStore, nodeInteractionsStore, selectionStore } =
        loadStore();

      selectionStore.deselectAllObjects([configuredEmbeddableNode.id]);
      nodeConfigurationStore.setDirtyState(dirtyState);

      const done = vi.fn();

      vi.mocked(nodeInteractionsStore.getNodeFactory).mockImplementation(
        () => ({ className: "mock.node.factory" }),
      );
      vi.mocked(nodeConfigurationStore.applySettings).mockImplementation(() =>
        Promise.resolve(true),
      );

      nodeConfigurationStore
        .autoApplySettings()
        .then(done)
        .catch(() => {});

      await flushPromises();

      expect(nodeConfigurationStore.applySettings).toHaveBeenCalled();
      expect(done).toHaveBeenCalledWith({
        didPrompt: false,
        canContinue: true,
      });

      expect(trackFn).toHaveBeenCalledWith({
        id: "configuration_completed::nodedialog_click_autoapply",
        payload: {
          nodeFactoryId: "mock.node.factory",
          state: "success",
        },
      });
    });

    it("handles auto apply (apply failed -> prompt and discard)", async () => {
      const { nodeConfigurationStore, nodeInteractionsStore, selectionStore } =
        loadStore();

      selectionStore.deselectAllObjects([configuredEmbeddableNode.id]);
      nodeConfigurationStore.setDirtyState(dirtyState);

      const done = vi.fn();

      vi.mocked(nodeInteractionsStore.getNodeFactory).mockImplementation(
        () => ({ className: "mock.node.factory" }),
      );
      vi.mocked(nodeConfigurationStore.applySettings).mockImplementation(() =>
        Promise.resolve(false),
      );
      kdsModalAskConfirmation.mockResolvedValueOnce({ confirmed: true });

      nodeConfigurationStore
        .autoApplySettings()
        .then(done)
        .catch(() => {});

      await flushPromises();

      expect(nodeConfigurationStore.applySettings).toHaveBeenCalled();
      expect(kdsModalAskConfirmation).toHaveBeenCalled();
      expect(nodeConfigurationStore.discardSettings).toHaveBeenCalled();

      expect(done).toHaveBeenCalledWith({
        didPrompt: true,
        canContinue: true,
      });

      expect(trackFn).toHaveBeenCalledWith({
        id: "configuration_completed::nodedialog_click_autoapply",
        payload: {
          nodeFactoryId: "mock.node.factory",
          state: "failed_invalid_setting",
        },
      });
    });

    it("handles auto apply (apply failed -> prompt and abort)", async () => {
      const { nodeConfigurationStore, nodeInteractionsStore, selectionStore } =
        loadStore();

      selectionStore.deselectAllObjects([configuredEmbeddableNode.id]);
      nodeConfigurationStore.setDirtyState(dirtyState);

      const done = vi.fn();

      vi.mocked(nodeInteractionsStore.getNodeFactory).mockImplementation(
        () => ({ className: "mock.node.factory" }),
      );
      vi.mocked(nodeConfigurationStore.applySettings).mockImplementation(() =>
        Promise.resolve(false),
      );
      kdsModalAskConfirmation.mockResolvedValueOnce({ confirmed: false });

      nodeConfigurationStore
        .autoApplySettings()
        .then(done)
        .catch(() => {});

      await flushPromises();

      expect(nodeConfigurationStore.applySettings).toHaveBeenCalled();
      expect(kdsModalAskConfirmation).toHaveBeenCalled();
      expect(nodeConfigurationStore.discardSettings).not.toHaveBeenCalled();

      expect(done).toHaveBeenCalledWith({
        didPrompt: true,
        canContinue: false,
      });

      expect(trackFn).toHaveBeenCalledWith({
        id: "configuration_completed::nodedialog_click_autoapply",
        payload: {
          nodeFactoryId: "mock.node.factory",
          state: "failed_invalid_setting",
        },
      });
    });
  });

  describe("setIsLargeMode", () => {
    it("should toggle to large and dispatch a DisplayModeEvent event", () => {
      const { nodeConfigurationStore } = loadStore();

      const dispatcher = vi.fn();
      nodeConfigurationStore.setPushEventDispatcher(dispatcher);

      nodeConfigurationStore.setIsLargeMode(true);

      expect(nodeConfigurationStore.isLargeMode).toBe(true);
      expect(dispatcher).toHaveBeenCalledWith({
        eventType: "DisplayModeEvent",
        payload: { mode: "large" },
      });
    });

    it("should toggle to small and dispatch a DisplayModeEvent event", () => {
      const { nodeConfigurationStore } = loadStore();

      const dispatcher = vi.fn();
      nodeConfigurationStore.setPushEventDispatcher(dispatcher);

      nodeConfigurationStore.setIsLargeMode(false);

      expect(nodeConfigurationStore.isLargeMode).toBe(false);
      expect(dispatcher).toHaveBeenCalledWith({
        eventType: "DisplayModeEvent",
        payload: { mode: "small" },
      });
    });
  });

  describe("getters", () => {
    it("activeNode", () => {
      const { nodeConfigurationStore, selectionStore } = loadStore();

      expect(nodeConfigurationStore.activeContext).toBeNull();

      selectionStore.deselectAllObjects([configuredEmbeddableNode.id]);
      expect(nodeConfigurationStore.activeContext).toEqual({
        node: configuredEmbeddableNode,
        isEmbeddable: true,
      });

      selectionStore.deselectAllObjects([executedEmbeddableNode.id]);
      expect(nodeConfigurationStore.activeContext).toEqual({
        isEmbeddable: true,
        node: executedEmbeddableNode,
      });

      selectionStore.deselectAllObjects([nonEmbeddableNode.id]);
      expect(nodeConfigurationStore.activeContext).toEqual({
        isEmbeddable: false,
        node: nonEmbeddableNode,
      });

      selectionStore.deselectAllObjects([embeddableComponent.id]);
      expect(nodeConfigurationStore.activeContext).toEqual({
        isEmbeddable: true,
        node: embeddableComponent,
      });

      selectionStore.deselectAllObjects([nonEmbeddableComponent.id]);
      expect(nodeConfigurationStore.activeContext).toEqual({
        isEmbeddable: false,
        node: nonEmbeddableComponent,
      });
    });

    it("isConfigurationDisabled", () => {
      const { nodeConfigurationStore, selectionStore } = loadStore();
      const isDisabled = () => nodeConfigurationStore.isConfigurationDisabled;

      selectionStore.deselectAllObjects([configuredEmbeddableNode.id]);
      expect(isDisabled()).toBe(false);

      selectionStore.deselectAllObjects([executedEmbeddableNode.id]);
      expect(isDisabled()).toBe(true);

      selectionStore.deselectAllObjects([nonEmbeddableNode.id]);
      expect(isDisabled()).toBe(true);

      selectionStore.deselectAllObjects([embeddableComponent.id]);
      expect(isDisabled()).toBe(false);

      selectionStore.deselectAllObjects([executingEmbeddable.id]);
      expect(isDisabled()).toBe(true);
    });

    it("isConfigurationDisabled for non-writable workflows", () => {
      const { nodeConfigurationStore, selectionStore } = loadStore(false);
      const isDisabled = () => nodeConfigurationStore.isConfigurationDisabled;

      selectionStore.deselectAllObjects([configuredEmbeddableNode.id]);
      expect(isDisabled()).toBe(true);

      selectionStore.deselectAllObjects([executedEmbeddableNode.id]);
      expect(isDisabled()).toBe(true);

      selectionStore.deselectAllObjects([nonEmbeddableNode.id]);
      expect(isDisabled()).toBe(true);

      selectionStore.deselectAllObjects([embeddableComponent.id]);
      expect(isDisabled()).toBe(true);

      selectionStore.deselectAllObjects([executingEmbeddable.id]);
      expect(isDisabled()).toBe(true);
    });
  });
});
