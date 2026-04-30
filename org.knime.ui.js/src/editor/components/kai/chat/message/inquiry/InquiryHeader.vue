<script setup lang="ts">
defineProps<{
  title: string;
  description: string;
}>();
</script>

<template>
  <div class="header">{{ title }}</div>
  <div class="description">{{ description }}</div>
</template>

<style lang="postcss" scoped>
.header {
  font: var(--kds-font-base-title-medium-strong);
  line-height: var(--kds-core-line-height-singleline);
}
</style>
