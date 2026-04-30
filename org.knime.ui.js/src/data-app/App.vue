<script setup lang="ts">
import { onBeforeMount, ref } from "vue";
import { useStore } from "vuex";

import { embeddingSDK } from "@knime/hub-features";

import JobExecution from "./components/JobExecution.vue";
import { pageBuilderLoader } from "./util/pagebuilderLoader/pagebuilderLoader";

const isReady = ref(false);
const store = useStore();

onBeforeMount(async () => {
  try {
    await pageBuilderLoader(store);
    isReady.value = true;
  } catch (error) {
    embeddingSDK.guest.sendEmbeddingFailureMessage(error);
  }
});
</script>

<template>
  <JobExecution v-if="isReady" />
</template>
