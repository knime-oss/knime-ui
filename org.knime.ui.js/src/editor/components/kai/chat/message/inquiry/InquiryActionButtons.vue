<script setup lang="ts">
import { useTemplateRef } from "vue";

import { KdsButton } from "@knime/kds-components";

withDefaults(
  defineProps<{
    primaryLabel: string;
    secondaryLabel: string;
    primaryDisabled?: boolean;
  }>(),
  {
    primaryDisabled: false,
  },
);

defineEmits<{
  primary: [];
  secondary: [];
}>();

const primaryButtonRef =
  useTemplateRef<InstanceType<typeof KdsButton>>("primaryButton");
defineExpose({
  focusPrimary: () => {
    (primaryButtonRef.value?.$el as HTMLElement | undefined)?.focus();
  },
});
</script>

<template>
  <div class="controls">
    <slot />
    <div class="action-buttons">
      <KdsButton
        variant="transparent"
        :label="secondaryLabel"
        @click="$emit('secondary')"
      />
      <KdsButton
        ref="primaryButton"
        variant="filled"
        :label="primaryLabel"
        :disabled="primaryDisabled"
        @click="$emit('primary')"
      />
    </div>
  </div>
</template>

<style lang="postcss" scoped>
.controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);

  & .action-buttons {
    display: flex;
    gap: var(--kds-spacing-container-0-5x);
    justify-content: end;

    /* this makes all numbers have the same width, thus preventing jumping during the countdown */
    font-variant-numeric: tabular-nums;
  }
}
</style>
