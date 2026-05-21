import { afterEach, describe, expect, it, vi } from "vitest";
import { computed, nextTick, ref } from "vue";
import { mount } from "@vue/test-utils";

import PlusIcon from "@knime/styles/img/icons/node-stack.svg";

import Metainfo from "@/assets/metainfo.svg";
import { useIsKaiEnabled } from "@/composables/useIsKaiEnabled";
import { TABS } from "@/store/panel";
import { createNativeNode, createWorkflow } from "@/test/factories";
import { mockStores } from "@/test/utils/mockStores";
import Sidebar from "../Sidebar.vue";
import SidebarExtensionPanel from "../SidebarExtensionPanel.vue";

vi.mock("@/composables/useIsKaiEnabled");

// Prevent promise leaks from defineAsyncComponent loaders
vi.mock("@/components/nodeDescription/ContextAwareDescription.vue", () => ({
  default: { template: "<div />" },
}));
vi.mock("@/components/nodeRepository/NodeRepository.vue", () => ({
  default: { template: "<div />" },
}));
vi.mock("@/components/sidebar/SidebarSpaceExplorer.vue", () => ({
  default: { template: "<div />" },
}));
vi.mock("@/components/kai/legacy/KaiSidebar.vue", () => ({
  default: { template: "<div />" },
}));
vi.mock("@/components/workflowMonitor/WorkflowMonitor.vue", () => ({
  default: { template: "<div />" },
}));

// Prevent promise leak from createUnwrappedPromise
vi.mock("@knime/utils", async () => {
  const actual = await vi.importActual("@knime/utils");
  return {
    ...actual,
    promise: {
      ...(actual as any).promise,
      createUnwrappedPromise: () => ({
        promise: Promise.resolve(null),
        resolve: () => {},
        reject: () => {},
      }),
    },
  };
});

// Prevent promise leak from module-level side effect in useKdsDynamicModal
vi.mock("@knime/kds-components", () => ({
  useKdsDynamicModal: () => ({
    askConfirmation: vi.fn().mockResolvedValue({ confirmed: false }),
  }),
}));

const mockTrackFns = vi.hoisted(() => ({
  workflowInfoOpened: vi.fn(),
  nodeRepositoryOpened: vi.fn(),
  spaceExplorerOpened: vi.fn(),
  kaiOpened: vi.fn(),
  workflowMonitorOpened: vi.fn(),
}));
vi.mock("@/services/analytics", () => ({
  useAnalytics: () => ({
    workflowInfoOpened: mockTrackFns.workflowInfoOpened,
    nodeRepositoryOpened: mockTrackFns.nodeRepositoryOpened,
    spaceExplorerOpened: mockTrackFns.spaceExplorerOpened,
    kaiOpened: mockTrackFns.kaiOpened,
    workflowMonitorOpened: mockTrackFns.workflowMonitorOpened,
  }),
}));

describe("Sidebar", () => {
  const doMount = ({
    props = {},
    isWorkflowEmpty = false,
    isKaiEnabled = true,
  } = {}) => {
    const mockedStores = mockStores();

    mockedStores.applicationStore.setActiveProjectId("activeProject1");

    mockedStores.workflowStore.setActiveWorkflow(
      createWorkflow({
        projectId: "activeProject1",
        info: {
          name: "fileName",
          containerType: "project" as any,
          containerId: "cntId",
        },
        nodeTemplates: {},
        connections: {},
        workflowAnnotations: Object.create([]),
        dirty: false,
        nodes: isWorkflowEmpty
          ? Object.create({})
          : { "root:1": createNativeNode() },
      }),
    );

    const isKaiEnabledRef = ref(isKaiEnabled); // this one we can modify externally to affect the computed one
    const isKaiEnabledComputed = computed(() => isKaiEnabledRef.value);
    vi.mocked(useIsKaiEnabled).mockReturnValueOnce({
      isKaiEnabled: isKaiEnabledComputed,
    });

    const wrapper = mount(Sidebar, {
      props: {
        ...props,
      },
      global: {
        plugins: [mockedStores.testingPinia],
        stubs: {
          ContextAwareDescription: true,
          NodeRepository: true,
          SidebarSpaceExplorer: true,
          KaiSidebar: true,
          WorkflowMonitor: true,
        },
      },
    });

    const activateTab = async (tabName: string) => {
      await wrapper.find(`[title="${tabName}"] > input`).trigger("click");
    };

    return {
      ...mockedStores,
      wrapper,
      activateTab,
      isKaiEnabledRef,
    };
  };

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("renders default", async () => {
    const { wrapper } = doMount({ isWorkflowEmpty: false });

    await nextTick();
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.findComponent(Metainfo).exists()).toBe(true);
    expect(wrapper.findComponent(PlusIcon).exists()).toBe(true);

    expect(wrapper.find('[title="Info"]').classes("active")).toBe(true);
    expect(wrapper.find('[title="Nodes"]').classes("active")).toBe(false);
    wrapper.findAll("li").forEach((wp) => {
      expect(wp.classes("expanded")).toBe(true);
    });
  });

  describe("initialize default tab", () => {
    it("for empty workflows", () => {
      const { panelStore } = doMount({ isWorkflowEmpty: true });
      expect(panelStore.setCurrentProjectActiveTab).toHaveBeenCalledWith(
        TABS.NODE_REPOSITORY,
      );
    });

    it("for non-empty workflows", () => {
      const { panelStore } = doMount({ isWorkflowEmpty: false });
      expect(panelStore.setCurrentProjectActiveTab).toHaveBeenCalledWith(
        TABS.CONTEXT_AWARE_DESCRIPTION,
      );
    });
  });

  it.each([
    ["Info", mockTrackFns.workflowInfoOpened],
    ["Nodes", mockTrackFns.nodeRepositoryOpened],
    ["Explorer", mockTrackFns.spaceExplorerOpened],
    ["K-AI", mockTrackFns.kaiOpened],
    ["Monitor", mockTrackFns.workflowMonitorOpened],
  ])("expands and activates tab %s", async (tabName, trackFn) => {
    const { wrapper, activateTab } = doMount();
    // start by hiding the initial tab, to have a consistent state for all tests
    await activateTab("Info");

    await activateTab(tabName);
    expect(wrapper.find(`[title="${tabName}"]`).classes("expanded")).toBe(true);
    expect(wrapper.find(`[title="${tabName}"]`).classes("active")).toBe(true);
    expect(trackFn).toHaveBeenCalledWith();
  });

  it("clicking on open tab should close it", async () => {
    const tabName = "Info";
    const { wrapper, activateTab } = doMount();
    await activateTab(tabName);
    expect(wrapper.find(`[title="${tabName}"]`).classes("expanded")).toBe(
      false,
    );

    await activateTab(tabName);
    expect(wrapper.find(`[title="${tabName}"]`).classes("expanded")).toBe(true);
  });

  it("click on node repository icon when info panel is open closes both panels", async () => {
    const { panelStore, activateTab } = doMount();
    // open node repository
    await activateTab("Nodes");
    // emulate opening the info panel
    panelStore.openExtensionPanel();
    expect(panelStore.isExtensionPanelOpen).toBe(true);

    await activateTab("Nodes");
    expect(panelStore.isExtensionPanelOpen).toBe(false);
  });

  it("click on a different tab when extension panel is open, closes the extension panel", async () => {
    const { panelStore, activateTab } = doMount();

    await activateTab("Nodes");
    // emulate opening the info panel
    panelStore.openExtensionPanel();

    // back to Info
    await activateTab("Info");

    // back to node repository
    await activateTab("Nodes");

    expect(panelStore.isExtensionPanelOpen).toBe(false);
  });

  it("has portal for extension panel", () => {
    const { wrapper } = doMount();
    expect(wrapper.findComponent(SidebarExtensionPanel).exists()).toBe(true);
  });

  it("should hide the 'K-AI' tab if K-AI is disabled", () => {
    const { wrapper } = doMount({ isKaiEnabled: false });
    expect(wrapper.find('[title="K-AI"]').exists()).toBe(false);
  });

  it("should switch to the 'Info' tab from the 'K-AI' tab if K-AI gets disabled", async () => {
    const { wrapper, activateTab, isKaiEnabledRef } = doMount();
    await activateTab("K-AI");
    expect(wrapper.find('[title="K-AI"]').classes("active")).toBe(true);

    isKaiEnabledRef.value = false;

    await wrapper.vm.$nextTick();
    expect(wrapper.find('[title="Info"]').classes("active")).toBe(true);
  });
});
