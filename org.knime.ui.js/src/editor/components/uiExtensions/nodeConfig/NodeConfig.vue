<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useEventListener } from "@vueuse/core";
import { storeToRefs } from "pinia";

import { ToastStack } from "@knime/product-features/toasts";

import ManageVersionsWrapper from "@/components/workflowVersions/ManageVersionsWrapper.vue";
import { useNodeConfigurationStore } from "@/store/nodeConfiguration/nodeConfiguration";
import { useSelectionStore } from "@/store/selection";
import { useWorkflowVersionsStore } from "@/store/workflow/workflowVersions";
import { EMBEDDED_CONTENT_PANEL_ID__RIGHT } from "../common/utils";

import IncompatibleNodeConfigPlaceholder from "./IncompatibleNodeConfigPlaceholder.vue";
import NodeConfigWrapper from "./NodeConfigWrapper.vue";

const nodeConfigurationStore = useNodeConfigurationStore();
const versionsStore = useWorkflowVersionsStore();

const { singleSelectedNode } = storeToRefs(useSelectionStore());

const panel = ref<HTMLDialogElement>();

const isLargeMode = computed<boolean>({
  get: () => nodeConfigurationStore.isLargeMode,
  set: (value) => (nodeConfigurationStore.isLargeMode = value),
});

watch(isLargeMode, () => {
  if (isLargeMode.value) {
    panel.value!.close();
    panel.value!.showModal();
  } else {
    panel.value!.close();
    panel.value!.show();
  }
});

const exitLargeMode = () => {
  if (isLargeMode.value) {
    nodeConfigurationStore.setIsLargeMode(false);
  }
};

useEventListener(panel, "click", (event) => {
  if (event.target === panel.value) {
    exitLargeMode();
  }
});
</script>

<template>
  <dialog
    :id="EMBEDDED_CONTENT_PANEL_ID__RIGHT"
    ref="panel"
    class="node-config-embedded-content-panel"
    :class="{
      large: isLargeMode,
      small: !isLargeMode,
    }"
    @cancel="exitLargeMode"
  >
    <ToastStack v-if="isLargeMode" class="large-mode-toasts" />

    <ManageVersionsWrapper
      v-if="versionsStore.isSidepanelOpen && !singleSelectedNode"
    />

    <NodeConfigWrapper v-else @escape-pressed="exitLargeMode">
      <template #inactive>
        <IncompatibleNodeConfigPlaceholder />
      </template>
    </NodeConfigWrapper>
  </dialog>
</template>

<style lang="postcss" scoped>
/* style reset */
dialog {
  padding: 0;
  color: var(--kds-color-text-and-icon-neutral);
  border: none;

  &:focus-visible {
    outline: none;
  }
}

.large-mode-toasts {
  z-index: calc(v-bind("$zIndices.layerToasts"));
}

.node-config-embedded-content-panel {
  background-color: var(--kds-color-surface-default);

  &::backdrop {
    background: var(--kds-color-blanket-default);
  }

  &.small {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
  }

  &.large {
    width: 95vw;
    height: 95vh;
    border-radius: var(--kds-border-radius-container-0-37x);
    box-shadow: var(--kds-elevation-level-3);
  }
}
</style>
