import { ref } from "vue";
import { defineStore } from "pinia";

import type { ComponentNodeTemplatePreview } from "@/lib/data-mappers";

import { useComponentSearch } from "./useComponentSearch";

export const useSidebarComponentSearchStore = defineStore(
  "sidebarComponentSearch",
  () => {
    const activeDescription = ref<ComponentNodeTemplatePreview | null>(null);

    return { activeDescription, ...useComponentSearch() };
  },
);

export const useQuickActionComponentSearchStore = defineStore(
  "quickActionComponentSearch",
  () => {
    return useComponentSearch();
  },
);
