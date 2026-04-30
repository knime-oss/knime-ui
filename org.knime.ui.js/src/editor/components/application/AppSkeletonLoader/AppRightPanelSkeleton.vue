<script setup lang="ts">
import { onMounted, ref } from "vue";

import { KdsLoadingSkeleton } from "@knime/kds-components";

type Props = {
  width?: number;
  withBorder?: boolean;
  transparent?: boolean;
};

withDefaults(defineProps<Props>(), { withBorder: false, width: 1 });

/**
 * The number of milliseconds to wait before showing the loading dialog.
 * Otherwise, the loading dialog would flash for a very short time.
 */
const LOADING_DIALOG_DELAY = 200;
const afterDelay = ref(false);
onMounted(() => {
  setTimeout(() => {
    afterDelay.value = true;
  }, LOADING_DIALOG_DELAY);
});
</script>

<template>
  <div
    :class="[
      'right-panel-skeleton',
      { 'with-border': withBorder, transparent },
    ]"
  >
    <template v-if="!transparent && afterDelay">
      <KdsLoadingSkeleton variant="input-with-label" :repeat="3" />
      <div class="two-columns">
        <KdsLoadingSkeleton variant="input-with-label" />
        <KdsLoadingSkeleton variant="input-with-label" />
      </div>
      <KdsLoadingSkeleton variant="input-with-label" :repeat="3" />
    </template>
  </div>
</template>

<style lang="postcss" scoped>
.right-panel-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--kds-spacing-container-1x);
  min-width: calc(v-bind("width") * 1px);
  height: 100%;
  margin-left: auto;
  overflow: hidden;
  background-color: var(--kds-color-surface-default);

  &.with-border {
    border-left: var(--kds-border-base-subtle);
  }

  &.transparent {
    background: transparent;
  }

  .two-columns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--kds-spacing-container-1x);
    margin-bottom: var(--kds-spacing-container-3x);
  }
}
</style>
