/* eslint-disable complexity */
import { API } from "@api";

import type { KnimeNode, NodeRelation } from "@/api/custom-types";
import type { NodePort, XY } from "@/api/gateway-api/generated-api";
import type { QuickActionMenuMode } from "@/components/workflowEditor/CanvasAnchoredComponents/QuickActionMenu/types";
import { freeSpaceInCanvas, ports } from "@/lib/workflow-canvas";
import { workflowDomain } from "@/lib/workflow-domain";
import { useAnalytics } from "@/services/analytics";
import { useCurrentCanvasStore } from "@/store/canvas/useCurrentCanvasStore";
import { useCanvasAnchoredComponentsStore } from "@/store/canvasAnchoredComponents/canvasAnchoredComponents";
import { useSelectionStore } from "@/store/selection";
import { useNodeInteractionsStore } from "@/store/workflow/nodeInteractions";
import { useWorkflowStore } from "@/store/workflow/workflow";
import { nodeSize } from "@/style/shapes";
import type { ShortcutExecuteContext, UnionToShortcutRegistry } from "../types";

type WorkflowEditorShortcuts = UnionToShortcutRegistry<
  | "openQuickNodeInsertionMenu"
  | "openQuickBuildMenu"
  | "autoConnectNodesDefault"
  | "autoConnectNodesFlowVar"
  | "autoDisconnectNodesDefault"
  | "autoDisconnectNodesFlowVar"
>;

const handleAutoConnection = (
  command:
    | typeof API.workflowCommand.AutoConnect
    | typeof API.workflowCommand.AutoDisconnect,
  flowVariablePortsOnly: boolean = false,
) => {
  const { projectId, workflowId } = useWorkflowStore().getProjectAndWorkflowIds;

  const { selectedNodeIds, getSelectedMetanodePortBars: selectedPortBars } =
    useSelectionStore();

  command({
    projectId,
    workflowId,
    selectedNodes: selectedNodeIds,
    workflowInPortsBarSelected: selectedPortBars.includes("in"),
    workflowOutPortsBarSelected: selectedPortBars.includes("out"),
    flowVariablePortsOnly,
  });
};

const canAutoConnectOrDisconnect = () => {
  const { isWritable } = useWorkflowStore();

  if (!isWritable) {
    return false;
  }

  const {
    getSelectedNodes: selectedNodes,
    getSelectedMetanodePortBars: selectedPortBars,
  } = useSelectionStore();

  const isSingleNodeSelected = selectedNodes.length === 1;
  const isAnyPortBarSelected = selectedPortBars.length !== 0;
  const isMultipleNodesSelected = selectedNodes.length > 1;

  return isSingleNodeSelected ? isAnyPortBarSelected : isMultipleNodesSelected;
};

const calculateNodeInsertionPosition = (
  node: KnimeNode,
  portIndex: number,
  portCount: number,
  nextSide: NodeRelation,
) => {
  const isOutports = nextSide === "SUCCESSORS";
  const portPositionValues = ports.positions({
    portCount,
    isMetanode: workflowDomain.node.isMetaNode(node),
    isOutports,
  });
  const xOffset = nodeSize * (isOutports ? 3 : -3);
  const startPoint: XY = {
    x: node.position.x + portPositionValues[portIndex][0] + xOffset,
    y: node.position.y + portPositionValues[portIndex][1],
  };
  return freeSpaceInCanvas.aroundPointWithFallback({
    startPoint,
    visibleFrame: useCurrentCanvasStore().value.getVisibleFrame,
    nodes: useWorkflowStore().activeWorkflow!.nodes,
  });
};

const openQuickActionMenu = (
  { payload }: ShortcutExecuteContext,
  menuMode: QuickActionMenuMode,
): {
  opened: boolean;
  target: {
    node: KnimeNode;
    port: NodePort;
    portTypeId: string;
    openedSide: NodeRelation;
  } | null;
} => {
  const positionFromContextMenu = payload?.metadata?.position as XY;
  const store = useCanvasAnchoredComponentsStore();
  const { isOpen, props: currentMenuProps } = store.quickActionMenu;

  // get current quick action menu info (if exists)
  const {
    nodeId: lastNodeId,
    port,
    position: lastPosition,
    nodeRelation,
    positionOrigin: lastPositionOrigin,
  } = currentMenuProps ?? {};
  const lastPortIndex = port?.index ?? -1;

  const predecessorNode = isOpen
    ? useNodeInteractionsStore().getNodeById(lastNodeId!)
    : useSelectionStore().singleSelectedNode;

  // 1. no single predecessor node, open quick action menu as detached
  if (predecessorNode === null) {
    const position =
      positionFromContextMenu ??
      freeSpaceInCanvas.aroundCenterWithFallback({
        visibleFrame: useCurrentCanvasStore().value.getVisibleFrame,
        nodes: useWorkflowStore().activeWorkflow!.nodes,
      });

    store.openQuickActionMenu({
      props: {
        position,
        initialMode: menuMode,
      },
    });

    return { opened: true, target: null };
  }

  // determine where and how to render quick action menu
  let nextSide = nodeRelation || "SUCCESSORS";
  if (lastPortIndex === 0) {
    nextSide = nodeRelation === "SUCCESSORS" ? "PREDECESSORS" : "SUCCESSORS";
  }
  const portCount =
    nextSide === "SUCCESSORS"
      ? predecessorNode.outPorts.length
      : predecessorNode.inPorts.length;
  const startIndex = portCount === 1 ? 0 : 1;
  const nextIndex =
    nextSide === nodeRelation ? (lastPortIndex + 1) % portCount : startIndex;
  const portIndex = lastNodeId === predecessorNode.id ? nextIndex : startIndex;

  const nextPort =
    nextSide === "SUCCESSORS"
      ? predecessorNode.outPorts[portIndex]
      : predecessorNode.inPorts[portIndex];

  const portSideWillChange = nextSide !== nodeRelation;
  const portSideChangesForCalculatedPosition =
    portSideWillChange && lastPositionOrigin !== "mouse";
  const useLastPosition = isOpen && !portSideChangesForCalculatedPosition;
  const position =
    useLastPosition && lastPosition
      ? lastPosition
      : calculateNodeInsertionPosition(
          predecessorNode,
          portIndex,
          portCount,
          nextSide,
        );

  // 2. predecessor node(s) exist, render quick action menu attached on the correct side
  store.openQuickActionMenu({
    props: {
      nodeId: predecessorNode.id,
      port: nextPort,
      position,
      nodeRelation: nextSide,
      positionOrigin: useLastPosition ? lastPositionOrigin : "calculated",
      initialMode: menuMode,
    },
  });

  return {
    opened: true,
    target: {
      node: predecessorNode,
      port: nextPort,
      portTypeId: nextPort.typeId,
      openedSide: nextSide,
    },
  };
};

const workflowEditorShortcuts: WorkflowEditorShortcuts = {
  openQuickNodeInsertionMenu: {
    text: "Quick add node",
    title: "Quick add node",
    hotkey: ["CtrlOrCmd", "."],
    additionalHotkeys: [{ key: ["Ctrl", " " /* Space */], visible: false }],
    group: "workflowEditor",
    execute: (ctx) => {
      const { opened, target } = openQuickActionMenu(ctx, "nodes");

      if (!opened) {
        return;
      }

      try {
        if (target) {
          const nodeFactoryId = useNodeInteractionsStore().getNodeFactory(
            target.node.id,
          ).className;

          // there's no contextmenu entry for this action, so when we have a target this
          // can only mean that it's a shortcut fired off when a node is selected
          useAnalytics().track({
            id: "qam_opened::keyboard_shortcut_",
            payload: {
              connectedTo: {
                nodeType: target.node.kind,
                nodePortId: target.portTypeId,
                nodePortIndex: target.port.index,
                nodeFactoryId,
                direction:
                  target.openedSide === "SUCCESSORS" ? "forward" : "backward",
              },
            },
          });
        } else {
          const trackId =
            ctx.payload.src === "contextmenu"
              ? "qam_opened::canvas_ctxmenu_quickaddnode"
              : "qam_opened::keyboard_shortcut_";

          useAnalytics().track({ id: trackId, payload: {} });
        }
      } catch (error) {
        consola.error("Failed to send analytics", error);
      }
    },
    condition: () => useWorkflowStore().isWritable,
  },
  openQuickBuildMenu: {
    text: "Quick Build with K-AI",
    title: "Quick Build with K-AI",
    hotkey: ["CtrlOrCmd", "Shift", "."],
    additionalHotkeys: [
      { key: ["Ctrl", "Shift", " " /* Space */], visible: false },
    ],
    group: "workflowEditor",
    execute: (ctx) => {
      openQuickActionMenu(ctx, "k-ai");
    },
    condition: () => useWorkflowStore().isWritable,
  },
  autoConnectNodesDefault: {
    text: "Connect nodes",
    title: "Connect nodes",
    hotkey: ["CtrlOrCmd", "L"],
    group: "workflowEditor",
    execute: (ctx) => {
      handleAutoConnection(API.workflowCommand.AutoConnect);

      if (ctx.payload.src === "global") {
        useAnalytics().track({
          id: "connection_created::keyboard_shortcut_connectnodes",
        });
      } else {
        useAnalytics().track({
          id: "connection_created::canvas_ctxmenu_connectnodes",
        });
      }
    },
    condition: canAutoConnectOrDisconnect,
  },
  autoConnectNodesFlowVar: {
    text: "Connect nodes by flow variable port",
    title: "Connect nodes by flow variable port",
    hotkey: ["CtrlOrCmd", "K"],
    group: "workflowEditor",
    execute: (ctx) => {
      handleAutoConnection(API.workflowCommand.AutoConnect, true);

      if (ctx.payload.src === "global") {
        useAnalytics().track({
          id: "connection_created::keyboard_shortcut_connectflowvar",
        });
      } else {
        useAnalytics().track({
          id: "connection_created::canvas_ctxmenu_connectflowvar",
        });
      }
    },
    condition: canAutoConnectOrDisconnect,
  },
  autoDisconnectNodesDefault: {
    text: "Disconnect nodes",
    title: "Disconnect nodes",
    hotkey: ["CtrlOrCmd", "Shift", "L"],
    group: "workflowEditor",
    execute: () => {
      handleAutoConnection(API.workflowCommand.AutoDisconnect);
    },
    condition: canAutoConnectOrDisconnect,
  },
  autoDisconnectNodesFlowVar: {
    text: "Disconnect nodes' flow variable ports",
    title: "Disconnect nodes' flow variable ports",
    hotkey: ["CtrlOrCmd", "Shift", "K"],
    group: "workflowEditor",
    execute: () => {
      handleAutoConnection(API.workflowCommand.AutoDisconnect, true);
    },
    condition: canAutoConnectOrDisconnect,
  },
};

export default workflowEditorShortcuts;
