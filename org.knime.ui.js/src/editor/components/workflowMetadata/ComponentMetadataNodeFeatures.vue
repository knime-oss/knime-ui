<script setup lang="ts">
import { computed } from "vue";

import { NodeDescriptionTabs } from "@knime/product-features/nodes";

import type { AvailablePortTypes, ComponentMetadata } from "@/api/custom-types";
import type {
  ComponentPortDescription,
  NodeDialogOptionGroup,
  NodePortDescription,
  NodeViewDescription,
} from "@/api/gateway-api/generated-api";
import MetadataPortEditor, {
  type PortEditorData,
} from "@/components/workflowMetadata/MetadataPortEditor.vue";
import { workflowDomain } from "@/lib/workflow-domain";
import SidebarPanelSubHeading from "../common/side-panel/SidebarPanelSubHeading.vue";

export interface NodeFeatures {
  options: Array<NodeDialogOptionGroup>;
  views: Array<NodeViewDescription>;
  inPorts: Array<NodePortDescription>;
  dynInPorts?: Array<NodePortDescription>;
  outPorts: Array<NodePortDescription>;
  dynOutPorts?: Array<NodePortDescription>;
}

type Props = {
  // actual editable data
  inPorts: Array<ComponentPortDescription>;
  outPorts: Array<ComponentPortDescription>;

  // all metadata
  componentMetadata: ComponentMetadata;
  availablePortTypes: AvailablePortTypes;
  editable?: boolean;
};

const props = withDefaults(defineProps<Props>(), {
  editable: false,
});

const toEditableMetadataPort = (
  port: NodePortDescription,
  name: string,
  description: string,
) => {
  const fullPortType = workflowDomain.port.typeIdToFullPortType(
    props.availablePortTypes,
    port.typeId,
  );
  return {
    id: fullPortType.typeId,
    name,
    type: fullPortType.type,
    typeDisplayName: port.typeName ?? "",
    description,
    color: fullPortType.color,
  };
};

// join together editable data (might be changed) with non-editable metadata
const fullPortValue = computed(() => {
  return {
    inPorts: (props.componentMetadata.inPorts || []).map((p, index) =>
      toEditableMetadataPort(
        p,
        props.inPorts[index].name ?? "",
        props.inPorts[index].description ?? "",
      ),
    ),
    outPorts: (props.componentMetadata.outPorts || []).map((p, index) =>
      toEditableMetadataPort(
        p,
        props.outPorts[index].name ?? "",
        props.outPorts[index].description ?? "",
      ),
    ),
  };
});

const optionsData = computed(() => {
  return props.componentMetadata.options?.map((group) => {
    return {
      sectionName: group.sectionName ?? "Options",
      sectionDescription: group.sectionDescription,
      fields: group.fields ?? [],
    };
  });
});

const emit = defineEmits<{
  (e: "update:inPorts", value: Array<ComponentPortDescription>): void;
  (e: "update:outPorts", value: Array<ComponentPortDescription>): void;
}>();

const filterPortData = (fullPorts: PortEditorData[]) =>
  fullPorts.map(({ name, description }) => ({
    name,
    description,
  }));
</script>

<template>
  <div v-if="editable" class="node-feature-editor">
    <template v-if="inPorts && inPorts.length > 0">
      <SidebarPanelSubHeading>Input ports</SidebarPanelSubHeading>
      <MetadataPortEditor
        :model-value="fullPortValue.inPorts"
        @update:model-value="emit('update:inPorts', filterPortData($event))"
      />
    </template>
    <template v-if="outPorts && outPorts.length > 0">
      <SidebarPanelSubHeading>Output ports</SidebarPanelSubHeading>
      <MetadataPortEditor
        :model-value="fullPortValue.outPorts"
        @update:model-value="emit('update:outPorts', filterPortData($event))"
      />
    </template>
  </div>
  <NodeDescriptionTabs
    v-else
    :input-ports="fullPortValue.inPorts"
    :output-ports="fullPortValue.outPorts"
    :views-data="componentMetadata.views"
    :options-data="optionsData"
    tab-bar-full-width
    class="node-description-tabs"
  />
</template>

<style lang="postcss" scoped>
@import url("@/assets/mixins.css");

.node-description-tabs {
  margin-top: var(--kds-spacing-container-1x);
}
</style>
