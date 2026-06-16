<script setup lang="ts">
import { computed, ref } from "vue";
import { storeToRefs } from "pinia";

import {
  KdsPanel,
  type KdsPanelButtonAction,
  type KdsPanelHeadlineTrailingAction,
} from "@knime/kds-components";

import { NodeState } from "@/api/gateway-api/generated-api";
import AppRightPanelSkeleton from "@/components/application/AppSkeletonLoader/AppRightPanelSkeleton.vue";
import { useAnalytics } from "@/services/analytics";
import { useApplicationStore } from "@/store/application/application";
import { useNodeConfigurationStore } from "@/store/nodeConfiguration/nodeConfiguration";
import { usePanelStore } from "@/store/panel";
import { useExecutionStore } from "@/store/workflow/execution";
import { useNodeInteractionsStore } from "@/store/workflow/nodeInteractions";
import { useWorkflowStore } from "@/store/workflow/workflow";
import type { UIExtensionLoadingState } from "../common/types";

import NodeConfigLoader from "./NodeConfigLoader.vue";

const mountKey = ref(0);
const loadingState = ref<UIExtensionLoadingState>({ value: "unset" });
const areControlsVisible = ref(true);

const { activeProjectId: projectId } = storeToRefs(useApplicationStore());
const { activeWorkflow } = storeToRefs(useWorkflowStore());
const nodeConfigurationStore = useNodeConfigurationStore();
const {
  isLargeMode,
  activeExtensionConfig,
  dirtyState,
  activeContext,
  isConfigurationDisabled,
} = storeToRefs(nodeConfigurationStore);
const panelStore = usePanelStore();

const workflowId = computed(() => activeWorkflow.value!.info.containerId);
const versionId = computed(() => activeWorkflow.value!.info.version);
const canBeEnlarged = computed(
  () => activeExtensionConfig.value?.canBeEnlarged ?? false,
);

defineEmits<{
  escapePressed: [];
}>();

const nodeInteractionStore = useNodeInteractionsStore();

const nodeName = computed<string>(() =>
  activeContext.value
    ? nodeInteractionStore.getNodeName(activeContext.value.node.id)
    : "",
);

const isUIExtensionLoading = computed(
  () => loadingState.value.value === "loading",
);

const isUIExtensionReady = computed(() => loadingState.value.value === "ready");

const tryExitLargeMode = () => {
  if (isLargeMode.value) {
    nodeConfigurationStore.setIsLargeMode(false);
  }
};

const applySettings = async (nodeId: string, execute?: boolean) => {
  const isApplied = await nodeConfigurationStore.applySettings({
    nodeId,
    execute,
  });

  const nodeFactoryId = nodeInteractionStore.getNodeFactory(nodeId).className;

  useAnalytics().configurationCompletedApply({
    state: isApplied ? "success" : "failed_invalid_setting",
    nodeFactoryId,
  });

  tryExitLargeMode();
};

const executeActiveNode = async () => {
  if (activeContext.value) {
    await useExecutionStore().executeNodes([activeContext.value.node.id]);
    tryExitLargeMode();
  }
};

const discardSettings = () => {
  // Currently there's no way to discard the node dialog internal state
  // via the ui-extension service. So we just re-mount the component to force a clear
  mountKey.value++;

  nodeConfigurationStore.discardSettings();
  tryExitLargeMode();
};

/*
 * Panel headline actions
 */
const panelHeadlineTrailingActions = computed(() => {
  if (!areControlsVisible.value) {
    return [];
  }

  const actions: KdsPanelHeadlineTrailingAction[] = [];

  if (canBeEnlarged.value) {
    if (isLargeMode.value && activeContext.value) {
      actions.push({
        type: "button",
        props: {
          leadingIcon: "minimize-dialog",
          label: "Minimize",
          variant: "transparent",
          dataTestId: "exit-large-mode",
        },
        onClick: tryExitLargeMode,
      });
    } else {
      actions.push({
        type: "button",
        props: {
          leadingIcon: "expand-panel",
          title: "Expand into a more advanced configuration view",
          ariaLabel: "Expand into a more advanced configuration view",
          variant: "transparent",
          dataTestId: "expand-dialog-btn",
        },
        onClick: () => nodeConfigurationStore.setIsLargeMode(true),
      });
    }
  }

  if (!isLargeMode.value) {
    actions.push({
      type: "button",
      props: {
        leadingIcon: "x-close",
        title: "Close",
        ariaLabel: "Close",
        variant: "transparent",
        dataTestId: "close-node-config",
      },
      onClick: () => {
        panelStore.isRightPanelExpanded = false;
      },
    });
  }

  return actions;
});

/*
 * Panel footer actions
 */
const nodeState = computed(
  () => activeContext.value?.node.state?.executionState,
);

const showExecuteOnlyButton = computed(
  () =>
    nodeState.value === NodeState.ExecutionStateEnum.CONFIGURED &&
    dirtyState.value.apply === "clean",
);

const canApplyOrDiscard = computed(() => {
  return dirtyState.value.apply !== "clean";
});

const canApplyAndExecute = computed(() => {
  switch (nodeState.value) {
    case NodeState.ExecutionStateEnum.IDLE:
    case NodeState.ExecutionStateEnum.CONFIGURED: {
      return dirtyState.value.apply !== "clean";
    }

    case NodeState.ExecutionStateEnum.EXECUTED: {
      return dirtyState.value.apply === "configured";
    }

    default: {
      return false;
    }
  }
});

const panelFooterLeadingActions = computed(() => {
  if (!areControlsVisible.value || !isUIExtensionReady.value) {
    return [];
  }

  const actions: KdsPanelButtonAction[] = [
    {
      type: "button",
      props: {
        label: "Discard",
        variant: "transparent",
        disabled: !canApplyOrDiscard.value,
      },
      onClick: discardSettings,
    },
  ];

  return actions;
});

const panelFooterTrailingActions = computed(() => {
  if (!areControlsVisible.value || !isUIExtensionReady.value) {
    return [];
  }

  const actions: KdsPanelButtonAction[] = [
    {
      type: "button",
      props: {
        label: "Apply",
        variant: "filled",
        disabled: !canApplyOrDiscard.value,
      },
      onClick: () => applySettings(activeContext.value!.node.id, false),
    },
  ];

  if (showExecuteOnlyButton.value) {
    actions.push({
      type: "button",
      props: {
        label: "Execute",
        variant: "outlined",
      },
      onClick: executeActiveNode,
    });
  } else {
    actions.push({
      type: "button",
      props: {
        label: "Apply and Execute",
        variant: "outlined",
        disabled: !canApplyAndExecute.value,
      },
      onClick: () => applySettings(activeContext.value!.node.id, true),
    });
  }

  return actions;
});
</script>

<template>
  <KdsPanel
    :body-variant="isUIExtensionLoading ? 'padded' : 'plain'"
    body-overflow="hidden"
    :headline="areControlsVisible ? nodeName : undefined"
    :headline-trailing-actions="panelHeadlineTrailingActions"
    :footer-leading-actions="panelFooterLeadingActions"
    :footer-trailing-actions="panelFooterTrailingActions"
  >
    <AppRightPanelSkeleton v-if="isUIExtensionLoading" />

    <template v-if="activeContext && activeContext.isEmbeddable">
      <NodeConfigLoader
        v-show="isUIExtensionReady"
        :key="mountKey"
        :aria-disabled="isConfigurationDisabled"
        :project-id="projectId!"
        :workflow-id="workflowId"
        :version-id="versionId"
        :selected-node="activeContext.node"
        @loading-state-change="loadingState = $event"
        @controls-visibility-change="areControlsVisible = $event"
        @escape-pressed="$emit('escapePressed')"
      />
    </template>
    <slot v-else name="inactive" />
  </KdsPanel>
</template>

<style lang="postcss" scoped>
/* TODO: UIEXT-2775 use a different approach */
[aria-disabled="true"] {
  pointer-events: none;
  user-select: none;
  opacity: 0.7;
  transition: opacity 150ms ease-out;
}
</style>
