<script setup lang="ts">
import { AppState } from "@/api/gateway-api/generated-api";
import { useKaiMode } from "@/composables/useKaiMode";

import AgenticKaiSidebar from "./AgenticKaiSidebar.vue";
import LegacyKaiSidebar from "./legacy/KaiSidebar.vue";

const { kaiMode } = useKaiMode();
</script>

<template>
  <LegacyKaiSidebar v-if="kaiMode === AppState.KaiModeEnum.LEGACY" />
  <AgenticKaiSidebar v-else />
</template>
