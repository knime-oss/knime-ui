<script setup lang="ts">
import { computed } from "vue";

import {
  type PortTemplate,
  type PortType,
} from "@knime/product-features/nodes";
import { sanitization } from "@knime/utils";

import { type ComponentNodeTemplatePreview } from "@/lib/data-mappers";

import DescriptionText from "./DescriptionText.vue";
import NodeDescriptionLayout from "./NodeDescriptionLayout.vue";

/*
 * Renders the description of a component's template (e.g from search)
 */
type Props = {
  componentNodeTemplatePreview: ComponentNodeTemplatePreview;
};

const props = defineProps<Props>();

defineEmits<{ close: [] }>();

const sanitizedDescription = computed(() =>
  sanitization.stripHTML(props.componentNodeTemplatePreview.description),
);

const toPortTemplateUi = (
  port: ComponentNodeTemplatePreview["inPorts"][number],
): PortTemplate => {
  return {
    id: port.typeId,
    name: port.name ?? "",
    description: sanitization.stripHTML(port.description ?? ""),
    type: port.type as PortType,
    typeDisplayName: port.typeName,
    optional: port.optional,
    color: port.color,
  };
};

const sanizitedInputPorts = computed<PortTemplate[]>(() =>
  props.componentNodeTemplatePreview.inPorts.map(toPortTemplateUi),
);
const sanizitedOutputPorts = computed(() =>
  props.componentNodeTemplatePreview.outPorts.map(toPortTemplateUi),
);
</script>

<template>
  <NodeDescriptionLayout
    :name="componentNodeTemplatePreview.name"
    :in-ports="sanizitedInputPorts"
    :out-ports="sanizitedOutputPorts"
    :show-close-button="true"
    @close="$emit('close')"
  >
    <template #description>
      <DescriptionText :value="sanitizedDescription" />
    </template>
  </NodeDescriptionLayout>
</template>
