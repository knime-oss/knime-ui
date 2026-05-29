<script setup lang="ts">
import { ref, watch } from "vue";
import { storeToRefs } from "pinia";

import type {
  DynamicPortGroup,
  PortTemplate,
} from "@knime/product-features/nodes";

import type {
  DynamicPortGroupDescription,
  NativeNodeDescription,
  NodeFactoryKey,
  NodePortDescription,
} from "@/api/gateway-api/generated-api";
import { nodeDescription } from "@/lib/data-mappers";
import { useApplicationStore } from "@/store/application/application";
import { useNodeDescriptionStore } from "@/store/nodeDescription/nodeDescription";

import NodeDescriptionContent from "./NodeDescriptionContent.vue";
import NodeDescriptionExtensionInfo from "./NodeDescriptionExtensionInfo.vue";
import NodeDescriptionLayout, {
  type NodeDescriptionUi,
} from "./NodeDescriptionLayout.vue";

/*
 * Component that renders a NativeNode's description, based on its template information
 */
type Props = {
  name: string;
  nodeTemplateId: string;
  nodeFactory: NodeFactoryKey;
  showCloseButton?: boolean;
};

const props = withDefaults(defineProps<Props>(), {
  showCloseButton: false,
});

const applicationStore = useApplicationStore();
const { availablePortTypes } = storeToRefs(applicationStore);
const nodeDescriptionStore = useNodeDescriptionStore();
const isLoading = ref(false);
defineEmits<{ close: [] }>();

const descriptionData = ref<NativeNodeDescription | null>(null);
const uiDescriptionData = ref<NodeDescriptionUi | null>(null);

const portDescriptionToUi = (port: NodePortDescription): PortTemplate => {
  return nodeDescription.portDescriptionToUi(availablePortTypes.value, port);
};

const dynamicPortGroupToUi = (
  group: DynamicPortGroupDescription,
): DynamicPortGroup => {
  return {
    name: group.name,
    description: group.description ?? "",
    types: group.supportedPortTypes?.map(portDescriptionToUi) ?? [],
  };
};

const nodeDescriptionToUi = (
  input: NativeNodeDescription,
): NodeDescriptionUi => {
  return {
    links: input.links,
    inPorts: input.inPorts?.map(portDescriptionToUi),
    outPorts: input.outPorts?.map(portDescriptionToUi),
    dynInPorts: input.dynamicInPortGroupDescriptions?.map(dynamicPortGroupToUi),
    dynOutPorts:
      input.dynamicOutPortGroupDescriptions?.map(dynamicPortGroupToUi),
    views: input.views,
    options: input.options?.map(nodeDescription.descriptionOptionsSectionToUi),
  };
};

const loadNativeNodeDescription = async () => {
  isLoading.value = true;

  try {
    const rawDescription = await nodeDescriptionStore.getNativeNodeDescription({
      factoryId: props.nodeTemplateId,
      nodeFactory: props.nodeFactory,
    });
    descriptionData.value = rawDescription;
    uiDescriptionData.value = nodeDescriptionToUi(rawDescription);
  } catch (error) {
    consola.error("NodeDescription::Problem fetching NativeNode description", {
      nodeTemplateId: props.nodeTemplateId,
      error,
    });
  } finally {
    isLoading.value = false;
  }
};

watch(
  [() => props.nodeTemplateId],
  async () => {
    await loadNativeNodeDescription();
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
    :dyn-in-ports="uiDescriptionData.dynInPorts"
    :dyn-out-ports="uiDescriptionData.dynOutPorts"
    :show-close-button="showCloseButton"
    @close="$emit('close')"
  >
    <template #description>
      <NodeDescriptionContent
        :description="descriptionData.description"
        :is-component="false"
      />
    </template>

    <template v-if="descriptionData.extension" #extension-info>
      <NodeDescriptionExtensionInfo :extension="descriptionData.extension" />
    </template>
  </NodeDescriptionLayout>
</template>
