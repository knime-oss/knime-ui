import type { ValueOf } from "type-fest";

import CreateComponent from "@knime/styles/img/icons/component.svg";
import LayoutIcon from "@knime/styles/img/icons/layout-editor.svg";
import CreateMetanode from "@knime/styles/img/icons/metanode-add.svg";

import type { KnimeNode } from "@/api/custom-types";
import {
  CollapseCommand,
  type ComponentNode,
  type MetaNode,
} from "@/api/gateway-api/generated-api";
import { workflowDomain } from "@/lib/workflow-domain";
import { APP_ROUTES } from "@/router/appRoutes";
import { useAnalytics } from "@/services/analytics";
import { useApplicationStore } from "@/store/application/application";
import { useLayoutEditorStore } from "@/store/layoutEditor/layoutEditor";
import { useSelectionStore } from "@/store/selection";
import { useUIControlsStore } from "@/store/uiControls/uiControls";
import { useComponentInteractionsStore } from "@/store/workflow/componentInteractions";
import { useNodeInteractionsStore } from "@/store/workflow/nodeInteractions";
import { useWorkflowStore } from "@/store/workflow/workflow";

import type { UnionToShortcutRegistry } from "./types";

type ComponentOrMetanodeShortcuts = UnionToShortcutRegistry<
  | "createMetanode"
  | "createComponent"
  | "openComponentOrMetanode"
  | "openParentWorkflow"
  | "expandMetanode"
  | "expandComponent"
  | "editName"
  | "linkComponent"
  | "updateComponent"
  | "unlinkComponent"
  | "changeHubItemVersion"
  | "changeComponentLinkVariant"
  | "openLayoutEditor"
  | "openLayoutEditorByNodeId"
  | "checkForComponentUpdates"
  | "lockSubnode"
  | "retryComponentPlaceholderLoading"
  | "cancelComponentPlaceholderLoading"
  | "deleteComponentPlaceholder"
>;

declare module "./registry" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface ShortcutsRegistry extends ComponentOrMetanodeShortcuts {}
}

const isComponent = (node?: KnimeNode): node is ComponentNode =>
  Boolean(node && workflowDomain.node.isComponent(node));

const isMetanode = (node?: KnimeNode): node is MetaNode =>
  Boolean(node && workflowDomain.node.isMetaNode(node));

const isLinked = (node?: KnimeNode) =>
  Boolean((isComponent(node) || isMetanode(node)) && node.link);

const canExpand = (kind: "metanode" | "component") => {
  const selectedNode = useSelectionStore().singleSelectedNode;

  if (!selectedNode) {
    return false;
  }

  if (!isComponent(selectedNode) && !isMetanode(selectedNode)) {
    return false;
  }

  if (
    !useWorkflowStore().isWritable ||
    selectedNode?.link ||
    selectedNode?.isLocked
  ) {
    return false;
  }

  return (
    selectedNode?.kind === kind &&
    selectedNode?.allowedActions?.canExpand !== "false"
  );
};

const canOpen = (kind: "metanode" | "component") => {
  const selectedNode = useSelectionStore().singleSelectedNode;

  if (!selectedNode) {
    return false;
  }

  if (!isComponent(selectedNode) && !isMetanode(selectedNode)) {
    return false;
  }

  if (selectedNode?.isLocked) {
    return (
      selectedNode.kind === kind &&
      useUIControlsStore().canLockAndUnlockSubnodes
    );
  }

  return selectedNode?.kind === kind;
};

const canInteractWithComponentPlaceholder = () => {
  const selectedComponentPlaceholder =
    useSelectionStore().getSelectedComponentPlaceholder;

  if (!selectedComponentPlaceholder) {
    return false;
  }

  return useWorkflowStore().isWritable && Boolean(selectedComponentPlaceholder);
};

const componentOrMetanodeShortcuts: ComponentOrMetanodeShortcuts = {
  createMetanode: {
    text: "Create metanode",
    title: "Create metanode",
    hotkey: ["CtrlOrCmd", "G"],
    group: "componentAndMetanode",
    icon: CreateMetanode,
    execute: async (context) => {
      const selectedNodes = useSelectionStore().getSelectedNodes;

      const { newNodeId } = await useWorkflowStore().collapseToContainer({
        containerType: CollapseCommand.ContainerTypeEnum.Metanode,
      });

      if (!newNodeId || !context.payload.src) {
        return;
      }

      const trackIdMap = Object.freeze({
        global: "containernode_created::keyboard_shortcut_",
        contextmenu: "containernode_created::canvas_ctxmenu_",
      });

      const trackId = trackIdMap[context.payload.src] as ValueOf<
        typeof trackIdMap
      >;

      useAnalytics().track({
        id: trackId,
        payload: {
          nodeType: "metanode",
          childrenNodes: selectedNodes.map((node) => {
            return {
              nodeType: node.kind,
              nodeFactoryId: workflowDomain.node.isNative(node)
                ? node.templateId
                : undefined,
            };
          }),
        },
      });
    },
    condition: () => {
      const selectedNodes = useSelectionStore().getSelectedNodes.length;
      const canCollapseSelectedNodes =
        useSelectionStore().getSelectedNodes.every(
          (node: KnimeNode) => node.allowedActions?.canCollapse !== "false",
        );
      const isWritable = useWorkflowStore().isWritable;

      return isWritable && canCollapseSelectedNodes && Boolean(selectedNodes);
    },
  },
  createComponent: {
    text: "Create component",
    title: "Create component",
    hotkey: ["CtrlOrCmd", "J"],
    group: "componentAndMetanode",
    icon: CreateComponent,
    execute: async (context) => {
      const selectedNodes = useSelectionStore().getSelectedNodes;

      const { newNodeId } = await useWorkflowStore().collapseToContainer({
        containerType: CollapseCommand.ContainerTypeEnum.Component,
      });

      if (!newNodeId || !context.payload.src) {
        return;
      }

      const trackIdMap = Object.freeze({
        global: "containernode_created::keyboard_shortcut_",
        contextmenu: "containernode_created::canvas_ctxmenu_",
      });

      const trackId = trackIdMap[context.payload.src] as ValueOf<
        typeof trackIdMap
      >;

      useAnalytics().track({
        id: trackId,
        payload: {
          nodeType: "component",
          childrenNodes: selectedNodes.map((node) => {
            return {
              nodeType: node.kind,
              nodeFactoryId: workflowDomain.node.isNative(node)
                ? node.templateId
                : undefined,
            };
          }),
        },
      });
    },
    condition: () => {
      const selectedNodes = useSelectionStore().getSelectedNodes.length;
      const canCollapseSelectedNodes =
        useSelectionStore().getSelectedNodes.every(
          (node: KnimeNode) => node.allowedActions?.canCollapse !== "false",
        );
      const isWritable = useWorkflowStore().isWritable;

      return isWritable && canCollapseSelectedNodes && Boolean(selectedNodes);
    },
  },
  openComponentOrMetanode: {
    text: () => `Open ${useSelectionStore().singleSelectedNode?.kind}`,
    hotkey: ["CtrlOrCmd", "Alt", "Enter"],
    group: "componentAndMetanode",
    description: "Open component or metanode",
    execute: async ({ $router, payload = {} }) => {
      const projectId = useApplicationStore().activeProjectId;
      const selectedNode = useSelectionStore().singleSelectedNode;
      const analyticsEventMapper = {
        contextmenu: "component_ctxmenu_",
        global: "keyboard_shortcut_",
      } as const;

      if (!selectedNode) {
        return;
      }

      if (!isComponent(selectedNode) && !isMetanode(selectedNode)) {
        return;
      }

      const { isLocked, id } = selectedNode;

      if (isLocked) {
        const isUnlocked = await useComponentInteractionsStore().unlockSubnode({
          nodeId: id,
        });

        if (!isUnlocked) {
          return;
        }
      }

      await $router.push({
        name: APP_ROUTES.WorkflowPage,
        params: { projectId, workflowId: id },
      });

      if (
        (isComponent(selectedNode) || isMetanode(selectedNode)) &&
        (payload.src === "contextmenu" || payload.src === "global")
      ) {
        const eventId = `containernode_entered::${
          analyticsEventMapper[payload.src]
        }` as const;
        useAnalytics().track({
          id: eventId,
          payload: {
            nodeType:
              selectedNode.kind === "component" ? "component" : "metanode",
          },
        });
      }
    },
    condition: () => {
      return canOpen("component") || canOpen("metanode");
    },
  },
  openParentWorkflow: {
    hotkey: ["CtrlOrCmd", "Alt", "Shift", "Enter"],
    text: "Open parent workflow",
    group: "componentAndMetanode",
    execute: ({ $router }) => {
      const projectId = useApplicationStore().activeProjectId;
      const activeWorkflowParents =
        useWorkflowStore().activeWorkflow?.parents ?? [];

      const id = activeWorkflowParents.at(-1)?.containerId;

      $router.push({
        name: APP_ROUTES.WorkflowPage,
        params: { projectId, workflowId: id },
        force: true,
        replace: true,
      });

      const activeWorkflow = useWorkflowStore().activeWorkflow;
      if (
        activeWorkflow &&
        (activeWorkflow.info.containerType === "component" ||
          activeWorkflow.info.containerType === "metanode")
      ) {
        useAnalytics().track({
          id: "containernode_exited::keyboard_shortcut_",
          payload: {
            nodeType: activeWorkflow.info.containerType,
          },
        });
      }
    },
    condition: () => {
      const activeWorkflowParents = useWorkflowStore().activeWorkflow?.parents;

      return (activeWorkflowParents ?? []).length > 0;
    },
  },
  expandMetanode: {
    text: "Expand metanode",
    title: "Expand metanode",
    hotkey: ["CtrlOrCmd", "Shift", "G"],
    group: "componentAndMetanode",
    execute: () => useWorkflowStore().expandContainerNode(),
    condition: () => canExpand("metanode"),
  },
  expandComponent: {
    text: "Expand component",
    title: "Expand component",
    hotkey: ["CtrlOrCmd", "Shift", "J"],
    group: "componentAndMetanode",
    execute: () => useWorkflowStore().expandContainerNode(),
    condition: () => canExpand("component"),
  },
  editName: {
    text: () => `Rename ${useSelectionStore().singleSelectedNode?.kind}`,
    hotkey: ["Shift", "F2"],
    group: "componentAndMetanode",
    description: "Rename component or metanode",
    execute: () =>
      useNodeInteractionsStore().openNameEditor(
        useSelectionStore().singleSelectedNode!.id,
      ),
    condition: () => {
      const selectedNode = useSelectionStore().singleSelectedNode;
      const isWritable = useWorkflowStore().isWritable;

      if (!selectedNode) {
        return false;
      }

      return (
        isWritable &&
        (isComponent(selectedNode) || isMetanode(selectedNode)) &&
        !isLinked(selectedNode)
      );
    },
  },
  linkComponent: {
    text: "Share",
    title: "Share component",
    execute: ({ payload = null }) => {
      const selectedNodeId =
        payload?.metadata?.nodeId || useSelectionStore().singleSelectedNode?.id;

      useComponentInteractionsStore().linkComponent({ nodeId: selectedNodeId });
    },
    condition: () => {
      const selectedNode = useSelectionStore().singleSelectedNode;

      if (!selectedNode) {
        return false;
      }

      return (
        useWorkflowStore().isWritable &&
        isComponent(selectedNode) &&
        !isLinked(selectedNode) &&
        useUIControlsStore().canDoComponentSharingOperations
      );
    },
  },
  updateComponent: {
    text: "Update component",
    title: "Update component",
    execute: ({ payload = null }) => {
      const selectedNodeId =
        payload?.metadata?.nodeId || useSelectionStore().singleSelectedNode?.id;

      useComponentInteractionsStore().updateComponents({
        nodeIds: [selectedNodeId],
      });
    },
    condition: () => {
      const selectedNode = useSelectionStore().singleSelectedNode;

      if (!selectedNode) {
        return false;
      }

      return (
        useWorkflowStore().isWritable &&
        isLinked(selectedNode) &&
        useUIControlsStore().canDoComponentSharingOperations
      );
    },
  },
  unlinkComponent: {
    text: "Disconnect link",
    title: "Unlink component",
    execute: ({ payload = null }) => {
      const selectedNodeId =
        payload?.metadata?.nodeId || useSelectionStore().singleSelectedNode?.id;

      useComponentInteractionsStore().unlinkComponent({
        nodeId: selectedNodeId,
      });
    },
    condition: () => {
      const selectedNode = useSelectionStore().singleSelectedNode;

      if (!selectedNode) {
        return false;
      }

      return (
        useWorkflowStore().isWritable &&
        isLinked(selectedNode) &&
        useUIControlsStore().canDoComponentSharingOperations
      );
    },
  },
  changeHubItemVersion: {
    text: "Change KNIME Hub item version",
    title: "Change KNIME Hub item version",
    execute: ({ payload = null }) => {
      const selectedNodeId =
        payload?.metadata?.nodeId || useSelectionStore().singleSelectedNode?.id;

      useComponentInteractionsStore().changeHubItemVersion({
        nodeId: selectedNodeId,
      });
    },
    condition: () => {
      const isWritable = useWorkflowStore().isWritable;
      const selectedNode = useSelectionStore().singleSelectedNode;

      if (!selectedNode) {
        return false;
      }

      const isHubItemVersionChangeable =
        isComponent(selectedNode) &&
        isLinked(selectedNode) &&
        selectedNode.link?.isHubItemVersionChangeable;

      return isWritable && isHubItemVersionChangeable;
    },
  },
  changeComponentLinkVariant: {
    text: "Change link type",
    title: "Change component link type",
    execute: ({ payload = null }) => {
      const selectedNodeId =
        payload?.metadata?.nodeId || useSelectionStore().singleSelectedNode?.id;

      useComponentInteractionsStore().changeComponentLinkVariant({
        nodeId: selectedNodeId,
      });
    },
    condition: () => {
      const isWritable = useWorkflowStore().isWritable;
      const selectedNode = useSelectionStore().singleSelectedNode;

      if (!selectedNode) {
        return false;
      }

      const isLinkVariantChangeable =
        isComponent(selectedNode) &&
        isLinked(selectedNode) &&
        selectedNode.link?.isLinkVariantChangeable;

      return (
        isWritable &&
        Boolean(isLinkVariantChangeable) &&
        useUIControlsStore().canDoComponentSharingOperations
      );
    },
  },
  openLayoutEditor: {
    text: "Open layout editor",
    title: "Open layout editor",
    hotkey: ["CtrlOrCmd", "D"],
    group: "componentAndMetanode",
    icon: LayoutIcon,
    execute: ({ payload }) => {
      // We are opening the component editor from within the component here,
      // so the workflowId is the nodeId of the component we want to show the editors for
      const { projectId, workflowId: nodeId } =
        useWorkflowStore().getProjectAndWorkflowIds;

      const activeWorkflow = useWorkflowStore().activeWorkflow;
      const parents = activeWorkflow?.parents?.at(0);

      useLayoutEditorStore().setLayoutContext({
        projectId,
        workflowId: parents?.containerId || nodeId,
        nodeId,
      });

      const analyticsEventMapper = Object.freeze({
        global: "layouteditor_opened::keyboard_shortcut_openlayouteditor",
        workflowToolbar:
          "layouteditor_opened::wftoolbar_button_openlayouteditor",
      });

      if (payload.src && payload.src in analyticsEventMapper) {
        useAnalytics().track({
          id: analyticsEventMapper[payload.src] as ValueOf<
            typeof analyticsEventMapper
          >,
        });
      }
    },
    condition: () => {
      const workflow = useWorkflowStore().activeWorkflow!;
      const isWritable = useWorkflowStore().isWritable;

      return (
        isWritable &&
        Boolean(
          workflowDomain.project.isComponentProjectOrWorkflow(workflow),
        ) &&
        useUIControlsStore().canOpenLayoutEditor
      );
    },
  },
  openLayoutEditorByNodeId: {
    text: "Open layout editor",
    title: "Open layout editor",
    description: "Open layout editor of selected component",
    hotkey: ["CtrlOrCmd", "Shift", "D"],
    group: "componentAndMetanode",
    icon: LayoutIcon,
    execute: ({ payload }) => {
      const nodeId = useSelectionStore().singleSelectedNode?.id ?? "";
      const { projectId, workflowId } =
        useWorkflowStore().getProjectAndWorkflowIds;

      useLayoutEditorStore().setLayoutContext({
        projectId,
        workflowId,
        nodeId,
      });

      const analyticsEventMapper = Object.freeze({
        contextmenu: "layouteditor_opened::canvas_ctxmenu_openlayouteditor",
        global: "layouteditor_opened::keyboard_shortcut_openlayouteditor",
      });

      if (payload.src && payload.src in analyticsEventMapper) {
        useAnalytics().track({
          id: analyticsEventMapper[payload.src] as ValueOf<
            typeof analyticsEventMapper
          >,
        });
      }
    },
    condition: () => {
      const selectedNode = useSelectionStore().singleSelectedNode;
      const isWritable = useWorkflowStore().isWritable;

      if (!selectedNode) {
        return false;
      }

      return (
        isWritable &&
        isComponent(selectedNode) &&
        !selectedNode?.isLocked &&
        !isLinked(selectedNode) &&
        useUIControlsStore().canOpenLayoutEditor
      );
    },
  },
  checkForComponentUpdates: {
    text: "Check for linked component updates",
    title: "Check for linked component updates",
    execute: async () => {
      // Get available updates
      await useComponentInteractionsStore().checkForLinkedComponentUpdates();
    },
    condition: () => {
      const { containsLinkedComponents } =
        useWorkflowStore().activeWorkflow!.info;
      const isWritable = useWorkflowStore().isWritable;

      return Boolean(containsLinkedComponents) && isWritable;
    },
  },
  lockSubnode: {
    text: "Lock",
    title: "Set password protection",
    execute: () => {
      const nodeId = useSelectionStore().singleSelectedNode!.id;

      useComponentInteractionsStore().lockSubnode({ nodeId });
    },
    condition: () => {
      const selectedNode = useSelectionStore().singleSelectedNode;

      if (!selectedNode) {
        return false;
      }

      if (!isComponent(selectedNode) || !isMetanode(selectedNode)) {
        return false;
      }

      return (
        selectedNode &&
        !selectedNode.isLocked &&
        useUIControlsStore().canLockAndUnlockSubnodes
      );
    },
  },
  retryComponentPlaceholderLoading: {
    text: "Retry",
    title: "Retry component loading",
    execute: () => {
      const selectedComponentPlaceholder =
        useSelectionStore().getSelectedComponentPlaceholder;

      if (!selectedComponentPlaceholder) {
        return;
      }

      useComponentInteractionsStore().cancelOrRetryComponentLoading({
        placeholderId: selectedComponentPlaceholder.id,
        action: "retry",
      });
    },
    condition: () => canInteractWithComponentPlaceholder(),
  },
  cancelComponentPlaceholderLoading: {
    text: "Cancel",
    title: "Cancel component loading",
    execute: () => {
      const selectedComponentPlaceholder =
        useSelectionStore().getSelectedComponentPlaceholder;

      if (!selectedComponentPlaceholder) {
        return;
      }

      useComponentInteractionsStore().cancelOrRetryComponentLoading({
        placeholderId: selectedComponentPlaceholder.id,
        action: "cancel",
      });
    },
    condition: () => canInteractWithComponentPlaceholder(),
  },
  deleteComponentPlaceholder: {
    text: "Delete",
    title: "Delete component placeholder",
    hotkey: ["Delete"],
    execute: () => {
      const selectedComponentPlaceholder =
        useSelectionStore().getSelectedComponentPlaceholder;

      if (!selectedComponentPlaceholder) {
        return;
      }

      useComponentInteractionsStore().deleteComponentPlaceholder({
        placeholderId: selectedComponentPlaceholder.id,
      });
    },
    condition: () => canInteractWithComponentPlaceholder(),
  },
};

export default componentOrMetanodeShortcuts;
