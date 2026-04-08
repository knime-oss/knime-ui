<script setup lang="ts">
import { onMounted, useTemplateRef } from "vue";

import {
  KdsCheckboxGroup,
  type KdsCheckboxGroupOption,
} from "@knime/kds-components";

defineProps<{
  possibleValues: KdsCheckboxGroupOption[];
}>();

const selectedOptionIds = defineModel<string[]>("selectedOptionIds", {
  required: true,
});

const inputGroupRef = useTemplateRef<HTMLElement>("inputGroupRef");
onMounted(() => {
  inputGroupRef.value?.querySelector<HTMLElement>("button")?.focus();
});
</script>

<template>
  <div ref="inputGroupRef">
    <KdsCheckboxGroup
      v-model="selectedOptionIds"
      :possible-values="possibleValues"
      alignment="vertical"
    />
  </div>
</template>
