<script setup lang="ts">
import {
  type DynamicPortGroup,
  type NodeDescriptionOptions,
  NodeDescriptionTabs,
  type NodeDescriptionView,
  type PortTemplate,
} from "@knime/product-features/nodes";

import type { Link } from "@/api/gateway-api/generated-api";
import CloseButton from "@/components/common/CloseButton.vue";
import ExternalResourcesList from "@/components/common/ExternalResourcesList.vue";
import SidebarPanelLayout from "../common/side-panel/SidebarPanelLayout.vue";
import SidebarPanelScrollContainer from "../common/side-panel/SidebarPanelScrollContainer.vue";

export type NodeDescriptionUi = {
  links?: Link[];
  inPorts?: PortTemplate[];
  outPorts?: PortTemplate[];
  dynInPorts?: DynamicPortGroup[];
  dynOutPorts?: DynamicPortGroup[];
  views?: NodeDescriptionView[];
  options?: NodeDescriptionOptions[];
};

/*
 * Component that renders a NativeNode or a Component description
 */
type Props = NodeDescriptionUi & {
  name: string;
  showCloseButton?: boolean;
};

withDefaults(defineProps<Props>(), {
  links: () => [],
  inPorts: () => [],
  outPorts: () => [],
  dynInPorts: () => [],
  dynOutPorts: () => [],
  views: () => [],
  options: () => [],
  isVisible: true,
  showCloseButton: false,
});

const emit = defineEmits<{
  close: [];
}>();
</script>

<template>
  <SidebarPanelLayout class="node-description">
    <template #header>
      <h2>{{ name ?? "" }}</h2>
      <CloseButton
        v-if="showCloseButton"
        class="close-button"
        @close="emit('close')"
      />
    </template>
    <SidebarPanelScrollContainer class="node-info">
      <slot name="description">
        <span class="placeholder">
          There is no description for this node.
        </span>
      </slot>

      <ExternalResourcesList :model-value="links" />

      <NodeDescriptionTabs
        :input-ports="inPorts"
        :dynamic-input-ports="dynInPorts"
        :output-ports="outPorts"
        :dynamic-output-ports="dynOutPorts"
        :views-data="views"
        :options-data="options"
        render-as-html
        tab-bar-full-width
        class="node-description-tabs"
      />

      <slot name="extension-info" />
    </SidebarPanelScrollContainer>
  </SidebarPanelLayout>
</template>

<style lang="postcss" scoped>
@import url("@/assets/mixins.css");

.node-description {
  & .placeholder {
    font-size: 13px;
    font-style: italic;
    color: var(--knime-dove-gray);

    &.no-node {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: center;
    }
  }

  & .node-description-tabs {
    margin-top: var(--kds-spacing-container-1x);
    margin-bottom: var(--kds-spacing-container-2x);
  }
}
</style>
