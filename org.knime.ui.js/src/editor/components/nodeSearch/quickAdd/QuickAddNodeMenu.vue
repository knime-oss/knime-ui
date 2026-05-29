<!-- eslint-disable no-undefined -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { storeToRefs } from "pinia";

import { SearchInput } from "@knime/components";

import type { AvailablePortTypes, NodeRelation } from "@/api/custom-types";
import {
  AddNodeCommand,
  type NodePort,
  type NodePortTemplate,
} from "@/api/gateway-api/generated-api";
import NodeRepositoryLoader from "@/components/nodeRepository/NodeRepositoryLoader.vue";
import type { QuickActionMenuContext } from "@/components/workflowEditor/CanvasAnchoredComponents/QuickActionMenu/types";
import type {
  NodeTemplateExtendedPort,
  NodeTemplateWithExtendedPorts,
} from "@/lib/data-mappers";
import { ports } from "@/lib/workflow-canvas";
import { workflowDomain } from "@/lib/workflow-domain";
import { useAnalytics } from "@/services/analytics";
import { useApplicationStore } from "@/store/application/application";
import { useLifecycleStore } from "@/store/application/lifecycle";
import { useQuickAddNodesStore } from "@/store/quickAddNodes";
import { useSettingsStore } from "@/store/settings";
import { useNodeInteractionsStore } from "@/store/workflow/nodeInteractions";
import { useWorkflowStore } from "@/store/workflow/workflow";

import QuickAddNodeDisabledWorkflowCoach from "./QuickAddNodeDisabledWorkflowCoach.vue";
import QuickAddNodeRecommendations from "./QuickAddNodeRecommendations.vue";
import QuickAddNodeSearchResults from "./QuickAddNodeSearchResults.vue";
import { useNodeRecommendations } from "./useNodeRecommendations";

type Props = {
  quickActionContext: QuickActionMenuContext;
};

const props = defineProps<Props>();

const calculatePortOffset = (params: {
  selectedPort: NodePort;
  templatePorts: (NodePortTemplate & NodeTemplateExtendedPort)[];
  availablePortTypes: AvailablePortTypes;
  nodeRelation: NodeRelation;
}) => {
  const { selectedPort, templatePorts, availablePortTypes, nodeRelation } =
    params;

  const portIndex = templatePorts.findIndex((templatePort) =>
    workflowDomain.port.checkCompatibility({
      fromPort: nodeRelation === "SUCCESSORS" ? selectedPort : templatePort,
      toPort: nodeRelation === "SUCCESSORS" ? templatePort : selectedPort,
      availablePortTypes,
    }),
  );

  const portCount = templatePorts.length + 1; // +1 for the mickey mouse port
  const positions = ports.positions({
    isOutports: nodeRelation === "PREDECESSORS",
    portCount,
  });

  if (portIndex === -1 && selectedPort.index === 0) {
    // will be a mickey mouse to mickey mouse flow port connection
    // NOTE: the index 0 is always the red mickey mouse port for nodes that
    // are on the workflow, NOT for them in the repo! They lack those ports completely.
    // TODO: fix the inconsistency with NXT-1489
    return positions[0];
  } else {
    return positions[portIndex + 1];
  }
};

const selectedNode = ref<NodeTemplateWithExtendedPorts | null>(null);

const {
  availablePortTypes,
  nodeRepositoryLoaded,
  nodeRepositoryLoadingProgress,
} = storeToRefs(useApplicationStore());
const { subscribeToNodeRepositoryLoadingEvent } = useLifecycleStore();
const { isWritable } = storeToRefs(useWorkflowStore());
const quickAddNodesStore = useQuickAddNodesStore();
const { searchIsActive, getFirstResult } = storeToRefs(quickAddNodesStore);
const { settings } = useSettingsStore();
const nodeInteractionsStore = useNodeInteractionsStore();

const nodeId = computed(() => props.quickActionContext.nodeId);
const canvasPosition = computed(() => props.quickActionContext.canvasPosition);
const port = computed(() => props.quickActionContext.port);
const nodeRelation = computed(() => props.quickActionContext.nodeRelation);

const displayMode = computed(() => {
  const { nodeRepositoryDisplayMode } = settings;
  if (nodeRepositoryDisplayMode === "tree") {
    return "list";
  }
  return nodeRepositoryDisplayMode;
});

const { hasNodeRecommendationsEnabled, fetchNodeRecommendations } =
  useNodeRecommendations(
    nodeId,
    computed(() => port.value?.index ?? null),
    nodeRelation,
  );

const trackInsertion = (
  source: "click" | "enter",
  newNodeId: string,
  newNodeFactoryId: string,
) => {
  const node = useNodeInteractionsStore().getNodeById(newNodeId ?? "");

  if (!node) {
    return;
  }

  if (props.quickActionContext.nodeId && props.quickActionContext.port) {
    const sourceNode = useNodeInteractionsStore().getNodeById(
      props.quickActionContext.nodeId,
    );
    const sourceNodeFactory = useNodeInteractionsStore().getNodeFactory(
      props.quickActionContext.nodeId,
    );

    const payload = {
      nodeType: node.kind as "component" | "node",
      nodeFactoryId: newNodeFactoryId,
      connectedTo: {
        nodeType: sourceNode!.kind,
        nodeFactoryId: sourceNodeFactory.className,
        nodePortIndex: props.quickActionContext.port.index,
        nodePortId: props.quickActionContext.port.typeId,
        direction:
          props.quickActionContext.nodeRelation === "SUCCESSORS"
            ? "forward"
            : "backward",
      },
    };
    if (source === "click") {
      useAnalytics().nodeCreatedQamClick(payload);
    } else {
      useAnalytics().nodeCreatedQamKeyboard(payload);
    }
  } else {
    const payload = {
      nodeType: node.kind as "component" | "node",
      nodeFactoryId: newNodeFactoryId,
    };
    if (source === "click") {
      useAnalytics().nodeCreatedQamClick(payload);
    } else {
      useAnalytics().nodeCreatedQamKeyboard(payload);
    }
  }
};

const addNode = async (
  nodeTemplate: NodeTemplateWithExtendedPorts,
  source: "click" | "enter",
) => {
  if (!isWritable.value || nodeTemplate === null) {
    return;
  }

  const { nodeFactory, inPorts, outPorts } = nodeTemplate;

  if (!nodeFactory) {
    return;
  }

  const [offsetX, offsetY] = port.value
    ? calculatePortOffset({
        selectedPort: port.value,
        templatePorts: nodeRelation.value === "SUCCESSORS" ? inPorts : outPorts,
        availablePortTypes: availablePortTypes.value,
        nodeRelation: nodeRelation.value || "SUCCESSORS",
      })
    : [0, 0];

  // add node
  const { x, y } = canvasPosition.value;

  const autoConnectOptions =
    nodeId.value && nodeRelation.value
      ? {
          sourceNodeId: nodeId.value,
          sourcePortIdx: port.value?.index,
          nodeRelation: nodeRelation.value as AddNodeCommand.NodeRelationEnum,
        }
      : undefined;

  const { newNodeId } = await nodeInteractionsStore.addNativeNode({
    position: {
      x: x - offsetX,
      y: y - offsetY,
    },
    nodeFactory,
    autoConnectOptions,
  });

  props.quickActionContext.closeMenu();

  if (newNodeId) {
    trackInsertion(source, newNodeId, nodeFactory.className);
  }
};

const searchEnterKey = () => {
  if (getFirstResult.value) {
    addNode(getFirstResult.value, "enter");
  }
};

const recommendationResults =
  ref<InstanceType<typeof QuickAddNodeRecommendations>>();

const searchResults = ref<InstanceType<typeof QuickAddNodeSearchResults>>();

const searchDownKey = () => {
  recommendationResults.value?.focusFirst();
  searchResults.value?.focusFirst();
};

onMounted(() => {
  props.quickActionContext.updateMenuStyle({
    height: "445px",
    anchor: nodeRelation.value === "SUCCESSORS" ? "top-left" : "top-right",
  });

  if (port.value) {
    quickAddNodesStore.setPortTypeId(port.value.typeId);
    quickAddNodesStore.setSearchNodeRelation(nodeRelation.value);
  }

  subscribeToNodeRepositoryLoadingEvent();
});

onBeforeUnmount(() => {
  quickAddNodesStore.clearRecommendedNodesAndSearchParams();
});

watch(port, async (newPort, oldPort) => {
  if (newPort && newPort?.index !== oldPort?.index) {
    // reset search on index switch (this is a common operation via the keyboard shortcut CTRL+.)
    quickAddNodesStore.clearSearchParams();

    // update type id for next search (if one was active it got reset by index change)
    // this needs to be done in all cases as clearSearchParams resets it
    quickAddNodesStore.setPortTypeId(newPort.typeId);
    // also update the node relation, as it will be 'null' otherwise
    quickAddNodesStore.setSearchNodeRelation(nodeRelation.value);

    // fetch new recommendations
    await fetchNodeRecommendations();
  }
});

const onSearchInputChange = (searchTerm: string) => {
  quickAddNodesStore.searchByQueryDebounced(searchTerm, {
    onDone: () => {
      useAnalytics().nodeSearchedQam({ keyword: searchTerm, repoType: "node" });
    },
  });
};
</script>

<template>
  <div class="header">
    <SearchInput
      ref="search"
      :disabled="!nodeRepositoryLoaded"
      :model-value="quickAddNodesStore.query"
      placeholder="Search compatible nodes"
      class="search-bar"
      focus-on-mount
      tabindex="0"
      data-allow-shortcuts="openQuickNodeInsertionMenu"
      @update:model-value="onSearchInputChange"
      @focusin="selectedNode = null"
      @keydown.enter.prevent.stop="searchEnterKey"
      @keydown.down.prevent.stop="searchDownKey"
    />
  </div>
  <hr />
  <template v-if="nodeRepositoryLoaded">
    <QuickAddNodeDisabledWorkflowCoach
      v-if="!hasNodeRecommendationsEnabled && !searchIsActive"
    />
    <template v-else>
      <QuickAddNodeSearchResults
        v-if="searchIsActive"
        ref="searchResults"
        v-model:selected-node="selectedNode"
        :display-mode="displayMode"
        @nav-reached-top="($refs.search as any).focus()"
        @add-node="addNode"
      />
      <QuickAddNodeRecommendations
        v-else
        ref="recommendationResults"
        v-model:selected-node="selectedNode"
        :display-mode="displayMode"
        @nav-reached-top="($refs.search as any).focus()"
        @add-node="addNode"
      />
    </template>
  </template>
  <template v-else>
    <NodeRepositoryLoader
      :progress="nodeRepositoryLoadingProgress?.progress"
      :extension-name="nodeRepositoryLoadingProgress?.extensionName"
    />
  </template>
</template>

<style lang="postcss" scoped>
@import url("@/assets/mixins.css");

&:focus {
  outline: none;
}

& .header {
  flex: none;
  padding: 10px;
  border-bottom: 1px solid var(--knime-silver-sand);
}

& :deep(.filtered-nodes-wrapper) {
  border-top: none;
}
</style>
