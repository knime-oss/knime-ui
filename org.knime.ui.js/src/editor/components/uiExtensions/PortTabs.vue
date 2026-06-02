<script setup lang="ts">
import { computed, nextTick, onMounted, onUpdated, useTemplateRef } from "vue";
import { storeToRefs } from "pinia";

import { TabBar } from "@knime/components";
import FlowVarTabIcon from "@knime/styles/img/icons/expose-flow-variables.svg";
import Eye from "@knime/styles/img/icons/eye.svg";

import type { KnimeNode } from "@/api/custom-types";
import { useCompositeViewActions } from "@/components/uiExtensions/compositeView/useCompositeViewActions";
import { workflowDomain } from "@/lib/workflow-domain";
import type { FullPortType } from "@/lib/workflow-domain";
import { useApplicationStore } from "@/store/application/application";
import { portIconRenderer } from "../common/portIconRenderer";

/**
 * Tab Bar that displays output ports of a given node.
 * */

type Props = {
  node: KnimeNode;
  modelValue?: string;
  disabled?: boolean;
  hasViewTab?: boolean;
};

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  disabled: false,
  hasViewTab: false,
});

defineEmits(["update:modelValue"]);

const applicationStore = useApplicationStore();
const { availablePortTypes } = storeToRefs(applicationStore);

const portToPortTab = (port: {
  index: number;
  name: string;
  type: FullPortType["type"];
  typeId: string;
  color?: string;
  optional?: boolean;
}) => ({
  value: String(port.index),
  icon: portIconRenderer({
    type: port.type,
    filled: !port.optional,
    color: port.color,
  }),
  label: `${port.index}: ${port.name}`,
});

const possibleTabValues = computed(() => {
  if (!props.node || !props.node.outPorts.length) {
    return [];
  }

  const { outPorts } = props.node;

  const isMetanode = workflowDomain.node.isMetaNode(props.node);

  const ports = (
    isMetanode
      ? // Metanodes don't have Mickey Mouse ears, so all ports are actual output ports.
        outPorts
      : // For normal nodes, the 0th port is the hidden flow variable port, so we remove it for now
        // and later reposition it to the end
        outPorts.slice(1)
  ).map((port) => {
    const fullPortType = workflowDomain.port.typeIdToFullPortType(
      availablePortTypes.value,
      port.typeId,
    );

    return portToPortTab({
      index: port.index,
      name: port.name ?? "",
      type: fullPortType.type,
      typeId: port.typeId,
      optional: port.optional,
      color: fullPortType.color,
    });
  });

  const baseValues: Array<{
    value: string;
    label: string;
    // eslint-disable-next-line
    icon: any;
    // eslint-disable-next-line
    extraComponent?: any;
    // eslint-disable-next-line
    extraComponentProps?: any;
  }> = [];

  // view tab always comes first
  if (props.hasViewTab) {
    baseValues.push({
      value: "view",
      label: "View",
      icon: Eye,
      ...useCompositeViewActions(props.node),
    });
  }

  // all ports go before the flow variables
  baseValues.push(...ports);

  // add the flow variables but skip for metanodes which don't have any
  if (!isMetanode) {
    baseValues.push({
      value: "0",
      label: "Flow Variables",
      icon: FlowVarTabIcon,
    });
  }

  return baseValues;
});

const tabBarRef = useTemplateRef("tabBarRef");

const applyShortcutAllowlist = () => {
  tabBarRef.value?.$el?.querySelectorAll("input").forEach((inputElement) => {
    inputElement.dataset.allowShortcuts = "activateOutputPort,detachOutputPort";
  });
};

onMounted(() => {
  nextTick(applyShortcutAllowlist);
});
onUpdated(() => {
  nextTick(applyShortcutAllowlist);
});
</script>

<template>
  <TabBar
    ref="tabBarRef"
    name="output-port"
    :model-value="modelValue"
    :disabled="disabled"
    :possible-values="possibleTabValues"
    @update:model-value="$emit('update:modelValue', $event)"
  />
</template>

<style lang="postcss" scoped>
/* override carousel scroller */
.shadow-wrapper {
  margin: 0;

  &::before,
  &::after {
    content: none;
  }

  & :deep(.carousel) {
    padding: 0;

    &::before,
    &::after {
      right: 0;
      bottom: 6px;
      left: 0;
    }
  }
}

/* WAC's TabBar overrides the sizes of SVGs which affects the icon */
:deep(svg) {
  width: 14px;
}

/* Flow variable icon */
:deep(circle[r="3"]) {
  fill: var(--knime-coral);
  stroke: var(--knime-coral);
  stroke-width: calc(32px / 14);
}

:deep(path) {
  stroke-width: calc(32px / 14);
}

/* Flow variable icon disabled */
:deep(input:disabled + span) {
  & circle {
    fill: var(--knime-coral-light);
    stroke: var(--knime-coral-light);
  }

  & polygon,
  & rect {
    fill: var(--knime-silver-sand);
    stroke: var(--knime-silver-sand);
  }

  & path {
    stroke: var(--knime-silver-sand);
  }
}

/* Flow variable icon active/hover */
:deep(input:not(:disabled):checked + span circle[r="3"]),
:deep(input:not(:disabled) + span:hover circle[r="3"]) {
  fill: var(--knime-coral-dark);
  stroke: var(--knime-coral-dark);
}
</style>
