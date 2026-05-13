import type { KnimeNode } from "@/api/custom-types";
import type { NodeTemplateWithExtendedPorts } from "@/lib/data-mappers";
import { useAnalytics } from "@/services/analytics";
import { useNodeInteractionsStore } from "@/store/workflow/nodeInteractions";

export const trackNodeCreation = (
  action: "dblclick" | "enter" | "dragdrop",
  data: {
    newNodeId: string;
    template: NodeTemplateWithExtendedPorts;
    connectedTo?: { node: KnimeNode };
  },
) => {
  switch (action) {
    case "dblclick":
    case "enter": {
      const connectedTo = data.connectedTo
        ? {
            nodeType: data.connectedTo.node.kind,
            nodeFactoryId: useNodeInteractionsStore().getNodeFactory(
              data.connectedTo.node.id,
            ).className,
          }
        : undefined;

      const nodePayload = {
        nodeType: "node" as const,
        nodeFactoryId: data.template.nodeFactory!.className,
        connectedTo,
      };

      if (action === "dblclick") {
        useAnalytics().nodeCreatedNodeRepoDoubleClick(nodePayload);
      } else {
        useAnalytics().nodeCreatedNodeRepoKeyboard(nodePayload);
      }
      break;
    }

    case "dragdrop": {
      useAnalytics().nodeCreatedNodeRepoDragDrop({
        nodeType: "node",
        nodeFactoryId: data.template.nodeFactory!.className,
      });
    }
  }
};
