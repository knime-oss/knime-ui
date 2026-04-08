<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from "vue";

import {
  KdsRadioButtonGroup,
  type KdsRadioButtonGroupOption,
} from "@knime/kds-components";

defineProps<{
  possibleValues: KdsRadioButtonGroupOption[];
}>();

const selectedOptionIds = defineModel<string[]>("selectedOptionIds", {
  required: true,
});

// Bridge: radio group uses a single string, parent uses string[]
const selectedId = computed({
  get: () => selectedOptionIds.value[0] ?? "",
  set: (id: string) => {
    selectedOptionIds.value = id ? [id] : [];
  },
});

const inputGroupRef = useTemplateRef<HTMLElement>("inputGroupRef");
onMounted(() => {
  inputGroupRef.value?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
});
</script>

<template>
  <div ref="inputGroupRef">
    <KdsRadioButtonGroup
      v-model="selectedId"
      :possible-values="possibleValues"
      alignment="vertical"
    />
  </div>
</template>
