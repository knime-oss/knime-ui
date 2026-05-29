<script setup lang="ts">
import { ref, watch } from "vue";
import { storeToRefs } from "pinia";

import type { PortTemplate } from "@knime/product-features/nodes";
import { sanitization } from "@knime/utils";

import type { ComponentNodeDescription } from "@/api/custom-types";
import type { NodePortDescription } from "@/api/gateway-api/generated-api";
import { nodeDescription } from "@/lib/data-mappers";
import { useApplicationStore } from "@/store/application/application";
import { useNodeDescriptionStore } from "@/store/nodeDescription/nodeDescription";

import NodeDescriptionContent from "./NodeDescriptionContent.vue";
import NodeDescriptionLayout, {
  type NodeDescriptionUi,
} from "./NodeDescriptionLayout.vue";

/*
 * Renders the description of a component node that is inserted in the workflow
 */
type Props = {
  nodeId: string;
  name: string;
  showCloseButton?: boolean;
};

const props = withDefaults(defineProps<Props>(), {
  showCloseButton: false,
});

const applicationStore = useApplicationStore();
const { availablePortTypes } = storeToRefs(applicationStore);
const nodeDescriptionStore = useNodeDescriptionStore();
const isLoading = ref(false);
defineEmits<{
  close: [];
}>();

const descriptionData = ref<ComponentNodeDescription | null>(null);
const uiDescriptionData = ref<NodeDescriptionUi | null>(null);

const sanitizeComponentDescription = (
  unsafeDescription: ComponentNodeDescription,
): ComponentNodeDescription => {
  const cleaned: ComponentNodeDescription = {
    ...unsafeDescription,
    inPorts: (unsafeDescription.inPorts ?? []).map((port) => ({
      ...port,
      description: sanitization.stripHTML(port.description ?? ""),
    })),
    outPorts: (unsafeDescription.outPorts ?? []).map((port) => ({
      ...port,
      description: sanitization.stripHTML(port.description ?? ""),
    })),
  };

  return cleaned;
};

const portDescriptionToUi = (port: NodePortDescription): PortTemplate => {
  return nodeDescription.portDescriptionToUi(availablePortTypes.value, port);
};

const nodeDescriptionToUi = (
  input: ComponentNodeDescription,
): NodeDescriptionUi => {
  return {
    links: input.links,
    inPorts: input.inPorts?.map(portDescriptionToUi),
    outPorts: input.outPorts?.map(portDescriptionToUi),
    views: input.views,
    options: input.options?.map(nodeDescription.descriptionOptionsSectionToUi),
  };
};

const loadComponentDescription = async () => {
  isLoading.value = true;

  try {
    const rawDescription = await nodeDescriptionStore.getComponentDescription({
      nodeId: props.nodeId,
    });
    const sanitizedDescription = sanitizeComponentDescription(rawDescription);
    descriptionData.value = sanitizedDescription;
    uiDescriptionData.value = nodeDescriptionToUi(sanitizedDescription);
  } catch (error) {
    consola.error("NodeDescription::Problem fetching Component description", {
      nodeId: props.nodeId,
      error,
    });
  } finally {
    isLoading.value = false;
  }
};

watch(
  [() => props.nodeId],
  async () => {
    await loadComponentDescription();
  },
  { immediate: true },
);
</script>

<template>
  <NodeDescriptionLayout
    v-if="!isLoading && descriptionData && uiDescriptionData"
    :name="name"
    :links="uiDescriptionData.links"
    :options="uiDescriptionData.options"
    :views="uiDescriptionData.views"
    :in-ports="uiDescriptionData.inPorts"
    :out-ports="uiDescriptionData.outPorts"
    :show-close-button="showCloseButton"
    @close="$emit('close')"
  >
    <template v-if="!isLoading && descriptionData" #description>
      <NodeDescriptionContent
        :description="descriptionData.description"
        :is-component="true"
      />
    </template>
  </NodeDescriptionLayout>
</template>
