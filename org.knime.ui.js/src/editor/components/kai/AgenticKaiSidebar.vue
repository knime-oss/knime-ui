<script setup lang="ts">
import { KdsPanel } from "@knime/kds-components";

import Chat from "./Chat.vue";
import { useKaiPanels } from "./legacy/panels/useKaiPanels";

const { panelComponent } = useKaiPanels();
</script>

<template>
  <KdsPanel headline="KNIME AI Assistant">
    <div v-if="panelComponent" class="panel-container">
      <component :is="panelComponent" />
    </div>
    <template v-else>
      <Chat />
    </template>
  </KdsPanel>
</template>

<style lang="postcss" scoped>
.panel-container {
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow-y: auto;
}
</style>
