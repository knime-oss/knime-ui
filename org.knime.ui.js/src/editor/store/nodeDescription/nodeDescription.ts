import { API } from "@api";
import { defineStore } from "pinia";

import { CURRENT_STATE_VERSION } from "@knime/product-features/versions";

import type { ComponentNodeDescription } from "@/api/custom-types";
import type {
  NativeNodeDescription,
  NodeFactoryKey,
} from "@/api/gateway-api/generated-api";
import { useWorkflowStore } from "@/store/workflow/workflow";

/**
 * Store that manages state for node and component descriptions.
 */

export const useNodeDescriptionStore = defineStore("nodeDescription", {
  state: () => ({
    /* nodeDescriptions cache */
    cache: new Map<string, NativeNodeDescription>(),
  }),
  actions: {
    async getNativeNodeDescription({
      factoryId,
      nodeFactory,
    }: {
      factoryId: string;
      nodeFactory: NodeFactoryKey;
    }): Promise<NativeNodeDescription> {
      const { className, settings } = nodeFactory;

      // Check if the node description is already in the cache
      if (this.cache.has(factoryId)) {
        consola.trace(
          "action::getNativeNodeDescription -> Retrieving node description from cache",
          { factoryId },
        );
        return this.cache.get(factoryId)!;
      }

      const params = {
        nodeFactoryKey: { className, settings },
      };

      try {
        const nativeNodeDescription = await API.node.getNodeDescription(params);

        this.cache.set(factoryId, nativeNodeDescription);

        return nativeNodeDescription;
      } catch (error) {
        consola.error(
          "action::getNativeNodeDescription -> Error calling API.node.getNodeDescription",
          { params, error },
        );

        throw error;
      }
    },

    async getComponentDescription({
      nodeId,
    }: {
      nodeId: string;
    }): Promise<ComponentNodeDescription> {
      const { getProjectAndWorkflowIds, activeWorkflow } = useWorkflowStore();
      const { projectId, workflowId } = getProjectAndWorkflowIds;
      const versionId = activeWorkflow?.info.version;
      const params = {
        projectId,
        workflowId,
        versionId: versionId ?? CURRENT_STATE_VERSION,
        nodeId,
      };

      try {
        const componentDescription =
          (await API.component.getComponentDescription(
            params,
          )) as ComponentNodeDescription; // TODO: NXT-2023 - remove type cast

        return componentDescription;
      } catch (error) {
        consola.error(
          "action::getComponentDescription -> Error calling API.node.getComponentDescription",
          { params, error },
        );

        throw error;
      }
    },
  },
});
