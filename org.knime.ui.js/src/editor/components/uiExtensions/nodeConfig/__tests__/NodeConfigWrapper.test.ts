/* eslint-disable vue/require-prop-types */
/* eslint-disable vue/one-component-per-file */
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick } from "vue";
import { flushPromises, mount } from "@vue/test-utils";

import type { KdsPanelButtonAction } from "@knime/kds-components";

const KdsPanelStub = defineComponent({
  name: "KdsPanel",
  props: {
    headline: {},
    headlineTrailingActions: { default: () => [] },
    footerLeadingActions: { default: () => [] },
    footerTrailingActions: { default: () => [] },
  },
  emits: ["close"],
  template: "<div><slot /></div>",
});

const NodeConfigLoaderStub = defineComponent({
  name: "NodeConfigLoaderStub",
  props: {
    projectId: {},
    workflowId: {},
    versionId: {},
    selectedNode: {},
  },
  emits: ["loadingStateChange", "controlsVisibilityChange", "escapePressed"],
  template: "<div />",
});

import { Node, NodeState } from "@/api/gateway-api/generated-api";
import AppRightPanelSkeleton from "@/components/application/AppSkeletonLoader/AppRightPanelSkeleton.vue";
import { createNativeNode, createWorkflow } from "@/test/factories";
import { mockStores } from "@/test/utils/mockStores";
import type { ExtensionConfig } from "../../common/types";
import NodeConfigWrapper from "../NodeConfigWrapper.vue";

const { trackconfigurationCompletedApplyMock } = vi.hoisted(() => ({
  trackconfigurationCompletedApplyMock: vi.fn(),
}));
vi.mock("@/services/analytics", () => ({
  useAnalytics: () => ({
    configurationCompletedApply: trackconfigurationCompletedApplyMock,
  }),
}));

describe("NodeConfigWrapper.vue", () => {
  const projectId = "project1";
  const workflowId = "workflow1";

  afterEach(() => {
    vi.clearAllMocks();
  });

  const idleNode = createNativeNode({
    id: "root:1",
    dialogType: Node.DialogTypeEnum.Web,
    state: { executionState: NodeState.ExecutionStateEnum.IDLE },
  });
  const configuredNode = createNativeNode({
    id: "root:2",
    dialogType: Node.DialogTypeEnum.Web,
    state: { executionState: NodeState.ExecutionStateEnum.CONFIGURED },
  });
  const executedNode = createNativeNode({
    id: "root:3",
    dialogType: Node.DialogTypeEnum.Web,
    state: { executionState: NodeState.ExecutionStateEnum.EXECUTED },
  });
  const executingNode = createNativeNode({
    id: "root:4",
    dialogType: Node.DialogTypeEnum.Web,
    state: { executionState: NodeState.ExecutionStateEnum.EXECUTING },
  });
  const nonEmbeddableNode = createNativeNode({
    id: "root:5",
    dialogType: Node.DialogTypeEnum.Swing,
    state: { executionState: NodeState.ExecutionStateEnum.EXECUTED },
  });

  const createStores = async (initiallySelectedNode?: string) => {
    const mockedStores = mockStores();
    mockedStores.settingsStore.settings.nodeDialogSize = 200;

    const workflow = createWorkflow({
      projectId,
      info: {
        containerId: workflowId,
      },
      nodes: {
        [idleNode.id]: idleNode,
        [configuredNode.id]: configuredNode,
        [executedNode.id]: executedNode,
        [executingNode.id]: executingNode,
        [nonEmbeddableNode.id]: nonEmbeddableNode,
      },
      nodeTemplates: {
        [idleNode.templateId]: { name: "template" },
        [configuredNode.templateId]: { name: "template" },
        [executedNode.templateId]: { name: "template" },
        [executingNode.templateId]: { name: "template" },
        [nonEmbeddableNode.templateId]: { name: "template" },
      },
    });

    mockedStores.applicationStore.setActiveProjectId(projectId);
    mockedStores.workflowStore.setActiveWorkflow(workflow);
    await mockedStores.selectionStore.selectNodes([
      initiallySelectedNode ?? idleNode.id,
    ]);

    return mockedStores;
  };

  type MountOpts = {
    initiallySelectedNode?: string;
    slots?: any;
  };

  const doMount = async ({ initiallySelectedNode, slots }: MountOpts = {}) => {
    const mockedStores = await createStores(initiallySelectedNode);

    vi.mocked(
      mockedStores.nodeInteractionsStore.getNodeFactory,
    ).mockReturnValue({ className: "mock.factory.id" });

    const wrapper = mount(NodeConfigWrapper, {
      global: {
        plugins: [mockedStores.testingPinia],
        stubs: {
          KdsPanel: KdsPanelStub,
          NodeConfigLoader: NodeConfigLoaderStub,
        },
      },
      slots,
    });

    return { wrapper, mockedStores };
  };

  const getKdsPanel = (wrapper: ReturnType<typeof mount>) =>
    wrapper.findComponent(KdsPanelStub);

  const clickAction = (action: KdsPanelButtonAction | undefined) =>
    action?.onClick?.(new MouseEvent("click"));

  const getHeadlineAction = (
    wrapper: ReturnType<typeof mount>,
    testId: string,
  ): KdsPanelButtonAction | undefined => {
    const actions: KdsPanelButtonAction[] =
      getKdsPanel(wrapper).props("headlineTrailingActions") ?? [];
    return actions.find(
      (a) =>
        a.type === "button" &&
        "dataTestId" in (a.props as object) &&
        (a.props as any).dataTestId === testId,
    );
  };

  const getFooterLeadingAction = (
    wrapper: ReturnType<typeof mount>,
    label: string,
  ) => {
    const actions: KdsPanelButtonAction[] =
      getKdsPanel(wrapper).props("footerLeadingActions") ?? [];
    return actions.find((a) => a.props.label === label);
  };

  const getFooterTrailingAction = (
    wrapper: ReturnType<typeof mount>,
    label: string,
  ) => {
    const actions: KdsPanelButtonAction[] =
      getKdsPanel(wrapper).props("footerTrailingActions") ?? [];
    return actions.find((a) => a.props.label === label);
  };

  describe("headline actions", () => {
    it("shows minimize button in large mode and exits large mode on click", async () => {
      const { wrapper, mockedStores } = await doMount();

      expect(getHeadlineAction(wrapper, "exit-large-mode")).toBeUndefined();

      mockedStores.nodeConfigurationStore.setIsLargeMode(true);
      mockedStores.nodeConfigurationStore.activeExtensionConfig = {
        canBeEnlarged: true,
      } as ExtensionConfig;

      await nextTick();
      const minimizeAction = getHeadlineAction(wrapper, "exit-large-mode");
      expect(minimizeAction).toBeDefined();

      clickAction(minimizeAction);
      expect(mockedStores.nodeConfigurationStore.isLargeMode).toBe(false);
    });

    it("shows expand button on small dialogs and toggles large mode", async () => {
      const { wrapper, mockedStores } = await doMount();

      mockedStores.nodeConfigurationStore.activeExtensionConfig = {
        canBeEnlarged: true,
      } as ExtensionConfig;
      await nextTick();

      const expandAction = getHeadlineAction(wrapper, "expand-dialog-btn");
      expect(expandAction).toBeDefined();
      clickAction(expandAction);
      expect(
        vi.mocked(mockedStores.nodeConfigurationStore.setIsLargeMode),
      ).toHaveBeenCalledWith(true);
    });

    it("does not show expand button in large mode when canBeEnlarged is false", async () => {
      const { wrapper, mockedStores } = await doMount();
      mockedStores.nodeConfigurationStore.setIsLargeMode(true);
      await nextTick();

      mockedStores.nodeConfigurationStore.activeExtensionConfig = {
        canBeEnlarged: false,
      } as ExtensionConfig;
      await nextTick();

      expect(
        getKdsPanel(wrapper).props("headlineTrailingActions"),
      ).toHaveLength(0);
      expect(getHeadlineAction(wrapper, "expand-dialog-btn")).toBeUndefined();
    });

    it("does not show expand button when dialog cannot be enlarged", async () => {
      const { wrapper, mockedStores } = await doMount();
      mockedStores.nodeConfigurationStore.activeExtensionConfig = {
        canBeEnlarged: false,
      } as ExtensionConfig;
      await nextTick();

      expect(getHeadlineAction(wrapper, "expand-dialog-btn")).toBeUndefined();
    });

    it("shows close button when not in large mode and collapses the right panel on click", async () => {
      const { wrapper, mockedStores } = await doMount();
      await nextTick();

      const closeAction = getHeadlineAction(wrapper, "close-node-config");
      expect(closeAction).toBeDefined();

      mockedStores.panelStore.isRightPanelExpanded = true;
      clickAction(closeAction);
      expect(mockedStores.panelStore.isRightPanelExpanded).toBe(false);
    });

    it("does not show close button in large mode", async () => {
      const { wrapper, mockedStores } = await doMount();
      mockedStores.nodeConfigurationStore.activeExtensionConfig = {
        canBeEnlarged: true,
      } as ExtensionConfig;
      mockedStores.nodeConfigurationStore.setIsLargeMode(true);
      await nextTick();

      expect(getHeadlineAction(wrapper, "close-node-config")).toBeUndefined();
    });
  });

  it("renders a loading skeleton when UIExtension is loading", async () => {
    const { wrapper } = await doMount();
    wrapper
      .findComponent(NodeConfigLoaderStub)
      .vm.$emit("loadingStateChange", { value: "loading", message: "" });

    await nextTick();
    expect(wrapper.findComponent(AppRightPanelSkeleton).exists()).toBe(true);
  });

  describe("dialog buttons", () => {
    const mountWithButtons = async (opts: MountOpts = {}) => {
      const result = await doMount({
        ...opts,
        initiallySelectedNode: opts.initiallySelectedNode ?? configuredNode.id,
      });

      result.wrapper
        .findComponent(NodeConfigLoaderStub)
        .vm.$emit("loadingStateChange", { value: "ready" });

      await nextTick();

      return result;
    };

    it("handles apply", async () => {
      const { wrapper, mockedStores } = await mountWithButtons();

      clickAction(getFooterTrailingAction(wrapper, "Apply"));

      expect(
        mockedStores.nodeConfigurationStore.applySettings,
      ).toHaveBeenCalledWith({
        nodeId: configuredNode.id,
        execute: false,
      });
    });

    it("handles apply and execute", async () => {
      const { wrapper, mockedStores } = await mountWithButtons();

      // Set dirty state so "Apply and Execute" is shown (not "Execute only")
      mockedStores.nodeConfigurationStore.dirtyState = {
        apply: "configured",
        view: "configured",
      };
      await nextTick();

      clickAction(getFooterTrailingAction(wrapper, "Apply and Execute"));

      expect(
        mockedStores.nodeConfigurationStore.applySettings,
      ).toHaveBeenCalledWith({
        nodeId: configuredNode.id,
        execute: true,
      });
    });

    it.each([
      [true, "success" as const],
      [false, "failed_invalid_setting" as const],
    ])(
      "tracks apply settings for apply success: %s",
      async (didApply, expectedEventState) => {
        const { wrapper, mockedStores } = await mountWithButtons();

        vi.mocked(
          mockedStores.nodeConfigurationStore.applySettings,
        ).mockImplementationOnce(() => Promise.resolve(didApply));

        clickAction(getFooterTrailingAction(wrapper, "Apply"));

        await flushPromises();

        expect(trackconfigurationCompletedApplyMock).toHaveBeenLastCalledWith({
          nodeFactoryId: "mock.factory.id",
          state: expectedEventState,
        });
      },
    );

    it("handles execute", async () => {
      const { wrapper, mockedStores } = await mountWithButtons();

      clickAction(getFooterTrailingAction(wrapper, "Execute"));

      expect(mockedStores.executionStore.executeNodes).toHaveBeenCalledWith([
        configuredNode.id,
      ]);
    });

    it("handles discard", async () => {
      const { wrapper, mockedStores } = await mountWithButtons();

      clickAction(getFooterLeadingAction(wrapper, "Discard"));

      expect(
        mockedStores.nodeConfigurationStore.discardSettings,
      ).toHaveBeenCalled();
    });

    it("minimizes large mode when applySettings is called", async () => {
      const { wrapper, mockedStores } = await mountWithButtons();

      mockedStores.nodeConfigurationStore.setIsLargeMode(true);
      vi.mocked(
        mockedStores.nodeConfigurationStore.applySettings,
      ).mockResolvedValue(true);

      clickAction(getFooterTrailingAction(wrapper, "Apply"));
      await flushPromises();

      expect(
        vi.mocked(mockedStores.nodeConfigurationStore).setIsLargeMode,
      ).toHaveBeenCalledWith(false);
    });

    it("minimizes large mode when discardSettings is called", async () => {
      const { wrapper, mockedStores } = await mountWithButtons();
      mockedStores.nodeConfigurationStore.setIsLargeMode(true);

      clickAction(getFooterLeadingAction(wrapper, "Discard"));

      expect(
        vi.mocked(mockedStores.nodeConfigurationStore).setIsLargeMode,
      ).toHaveBeenLastCalledWith(false);
    });

    it("minimizes large mode when executeActiveNode is called", async () => {
      const { wrapper, mockedStores } = await mountWithButtons();
      mockedStores.nodeConfigurationStore.setIsLargeMode(true);

      clickAction(getFooterTrailingAction(wrapper, "Execute"));
      await flushPromises();

      expect(
        vi.mocked(mockedStores.nodeConfigurationStore).setIsLargeMode,
      ).toHaveBeenCalledWith(false);
    });

    describe("button disabled states", () => {
      it("disables all buttons for IDLE node in clean state", async () => {
        const { wrapper } = await mountWithButtons({
          initiallySelectedNode: idleNode.id,
        });

        expect(getFooterLeadingAction(wrapper, "Discard")?.props.disabled).toBe(
          true,
        );
        expect(getFooterTrailingAction(wrapper, "Apply")?.props.disabled).toBe(
          true,
        );
        expect(
          getFooterTrailingAction(wrapper, "Apply and Execute")?.props.disabled,
        ).toBe(true);
        expect(getFooterTrailingAction(wrapper, "Execute")).toBeUndefined();
      });

      it("enables buttons for IDLE node in dirty state", async () => {
        const { wrapper, mockedStores } = await mountWithButtons({
          initiallySelectedNode: idleNode.id,
        });

        mockedStores.nodeConfigurationStore.dirtyState = {
          apply: "configured",
          view: "configured",
        };
        await nextTick();

        expect(getFooterLeadingAction(wrapper, "Discard")?.props.disabled).toBe(
          false,
        );
        expect(getFooterTrailingAction(wrapper, "Apply")?.props.disabled).toBe(
          false,
        );
        expect(
          getFooterTrailingAction(wrapper, "Apply and Execute")?.props.disabled,
        ).toBe(false);
        expect(getFooterTrailingAction(wrapper, "Execute")).toBeUndefined();
      });

      it("shows Execute button for CONFIGURED node in clean state", async () => {
        const { wrapper } = await mountWithButtons({
          initiallySelectedNode: configuredNode.id,
        });

        expect(getFooterLeadingAction(wrapper, "Discard")?.props.disabled).toBe(
          true,
        );
        expect(getFooterTrailingAction(wrapper, "Apply")?.props.disabled).toBe(
          true,
        );
        expect(getFooterTrailingAction(wrapper, "Execute")).toBeDefined();
        expect(
          getFooterTrailingAction(wrapper, "Execute")?.props.disabled,
        ).toBeFalsy();
        expect(
          getFooterTrailingAction(wrapper, "Apply and Execute"),
        ).toBeUndefined();
      });

      it("shows Apply and Execute for CONFIGURED node in dirty state", async () => {
        const { wrapper, mockedStores } = await mountWithButtons({
          initiallySelectedNode: configuredNode.id,
        });

        mockedStores.nodeConfigurationStore.dirtyState = {
          apply: "configured",
          view: "configured",
        };
        await nextTick();

        expect(getFooterLeadingAction(wrapper, "Discard")?.props.disabled).toBe(
          false,
        );
        expect(getFooterTrailingAction(wrapper, "Apply")?.props.disabled).toBe(
          false,
        );
        expect(
          getFooterTrailingAction(wrapper, "Apply and Execute")?.props.disabled,
        ).toBe(false);
        expect(getFooterTrailingAction(wrapper, "Execute")).toBeUndefined();
      });

      it("disables Apply and Execute for EXECUTED node with executed dirty state", async () => {
        const { wrapper, mockedStores } = await mountWithButtons({
          initiallySelectedNode: executedNode.id,
        });

        mockedStores.nodeConfigurationStore.dirtyState = {
          apply: "executed",
          view: "executed",
        };
        await nextTick();

        expect(getFooterLeadingAction(wrapper, "Discard")?.props.disabled).toBe(
          false,
        );
        expect(getFooterTrailingAction(wrapper, "Apply")?.props.disabled).toBe(
          false,
        );
        expect(
          getFooterTrailingAction(wrapper, "Apply and Execute")?.props.disabled,
        ).toBe(true);
      });

      it("enables Apply and Execute for EXECUTED node with configured dirty state", async () => {
        const { wrapper, mockedStores } = await mountWithButtons({
          initiallySelectedNode: executedNode.id,
        });

        mockedStores.nodeConfigurationStore.dirtyState = {
          apply: "configured",
          view: "configured",
        };
        await nextTick();

        expect(getFooterLeadingAction(wrapper, "Discard")?.props.disabled).toBe(
          false,
        );
        expect(getFooterTrailingAction(wrapper, "Apply")?.props.disabled).toBe(
          false,
        );
        expect(
          getFooterTrailingAction(wrapper, "Apply and Execute")?.props.disabled,
        ).toBe(false);
      });
    });
  });

  it("renders inactive slot when nothing is selected", async () => {
    const { wrapper, mockedStores } = await doMount({
      slots: { inactive: { template: '<div id="slotted" />' } },
    });
    await flushPromises();

    expect(wrapper.find("#slotted").exists()).toBe(false);

    await mockedStores.selectionStore.deselectAllObjects();

    expect(wrapper.find("#slotted").exists()).toBe(true);
  });

  it("renders inactive slot when node is not embeddable", async () => {
    const { wrapper } = await doMount({
      initiallySelectedNode: nonEmbeddableNode.id,
      slots: { inactive: { template: '<div id="slotted" />' } },
    });
    await flushPromises();

    expect(wrapper.find("#slotted").exists()).toBe(true);
  });
});
