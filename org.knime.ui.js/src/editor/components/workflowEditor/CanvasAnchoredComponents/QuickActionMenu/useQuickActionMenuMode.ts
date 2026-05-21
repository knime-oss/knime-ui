import { type Ref, computed, ref, watch } from "vue";

import type { NodeRelation } from "@/api/custom-types";
import type { NodePort } from "@/api/gateway-api/generated-api";
import { useIsKaiEnabled } from "@/composables/useIsKaiEnabled";
import { isBrowser } from "@/environment";
import { optional } from "@/lib/fp";
import { useAIAssistantStore } from "@/store/ai/legacy/aiAssistant";

import type { QuickActionMenuMode } from "./types";

const activeMode = ref<QuickActionMenuMode>("nodes");

export const useQuickActionMenuMode = ({
  port,
  nodeRelation,
  initialMode,
}: {
  port: Ref<NodePort | null>;
  nodeRelation: Ref<NodeRelation | null>;
  initialMode?: QuickActionMenuMode;
}) => {
  const { isKaiEnabled } = useIsKaiEnabled();
  const isQuickBuildModeAvailable = computed(() =>
    useAIAssistantStore().isQuickBuildModeAvailable(
      nodeRelation.value,
      port.value?.typeId,
    ),
  );

  const availableModes = computed(() => {
    return [
      { id: "nodes", text: "Nodes" },
      ...optional(isBrowser(), { id: "components", text: "Components" }),
      ...optional(isKaiEnabled.value && isQuickBuildModeAvailable.value, {
        id: "k-ai",
        text: "K-AI Build mode",
      }),
    ];
  });

  if (
    initialMode &&
    availableModes.value.some(({ id }) => id === initialMode)
  ) {
    activeMode.value = initialMode;
  }

  watch(
    [isKaiEnabled, isQuickBuildModeAvailable],
    () => {
      if (activeMode.value !== "k-ai") {
        return;
      }

      if (!isKaiEnabled.value || !isQuickBuildModeAvailable.value) {
        activeMode.value = "nodes";
      }
    },
    { immediate: true },
  );

  return {
    activeMode,
    availableModes,
  };
};
