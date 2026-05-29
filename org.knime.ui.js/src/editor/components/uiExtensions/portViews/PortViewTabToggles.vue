<script setup lang="ts">
import { computed, onMounted, ref, toRef, watch } from "vue";

import { Button, ValueSwitch } from "@knime/components";
import OpenInNewWindowIcon from "@knime/styles/img/icons/open-in-new-window.svg";

import type { KnimeNode } from "@/api/custom-types";
import type { MetaNodePort, NodePort } from "@/api/gateway-api/generated-api";
import { ports } from "@/lib/data-mappers";
import { workflowDomain } from "@/lib/workflow-domain";
import { useApplicationStore } from "@/store/application/application";
import { useUIControlsStore } from "@/store/uiControls/uiControls";
import { useWorkflowStore } from "@/store/workflow/workflow";

type Props = {
  uniquePortKey: string;
  selectedNode: KnimeNode;
  selectedPort: NodePort | MetaNodePort;
};

const props = defineProps<Props>();

const emit = defineEmits(["openViewInNewWindow"]);

const workflowStore = useWorkflowStore();
const uiControls = useUIControlsStore();
const applicationStore = useApplicationStore();
const canOpenDetatchedWindow = computed(
  () =>
    uiControls.canDetachPortViews &&
    !workflowStore.isActiveWorkflowFixedVersion,
);

const activeView = ref<number | null>(null);

const tabToggles = computed(() => {
  const { views: portViews } = workflowDomain.port.typeIdToFullPortType(
    applicationStore.availablePortTypes,
    props.selectedPort.typeId,
  );

  if (!portViews) {
    return [];
  }

  return ports.toRenderablePortViewState(
    portViews,
    props.selectedNode,
    props.selectedPort.index,
  );
});

const isTabItemDisabled = (
  item: ReturnType<typeof ports.toRenderablePortViewState>[number],
) => {
  return !item.detachable || item.disabled;
};

const setFirstTab = () => {
  activeView.value = tabToggles.value.at(0)
    ? Number(tabToggles.value.at(0)!.id)
    : null;
};

watch(toRef(props, "uniquePortKey"), () => {
  setFirstTab();
});

onMounted(() => {
  setFirstTab();
});

const openInNewWindow = (item: { id: string } | null = null) => {
  const viewIndex = item === null ? activeView.value : Number(item.id);
  emit("openViewInNewWindow", viewIndex);
};
</script>

<template>
  <div class="tab-toggles">
    <ValueSwitch
      v-if="tabToggles.length > 1"
      :class="['value-switch', { 'has-detach-button': canOpenDetatchedWindow }]"
      compact
      :model-value="activeView === null ? undefined : activeView.toString()"
      :possible-values="tabToggles"
      @update:model-value="activeView = Number($event)"
    >
      <template v-if="canOpenDetatchedWindow" #default="{ item }">
        <Button
          data-test-id="toggle-with-detach"
          class="open-window"
          :disabled="isTabItemDisabled(item)"
          :title="`Open ${item.text} view in new window`"
          @click="openInNewWindow(item)"
        >
          <OpenInNewWindowIcon />
        </Button>
      </template>
    </ValueSwitch>
    <Button
      v-if="tabToggles.length === 1 && canOpenDetatchedWindow"
      with-border
      class="fallback-open-window"
      title="Open port view in new window"
      @click="openInNewWindow(null)"
    >
      <OpenInNewWindowIcon />
      <span>Open in new window</span>
    </Button>
  </div>
  <slot :active-view="activeView" />
</template>

<style lang="postcss" scoped>
@import url("@/assets/mixins.css");

.tab-toggles {
  position: absolute;
  inset: 6px 0 0;
  z-index: v-bind("$zIndices.layerStaticPanelDecorations");
  display: flex;
  width: max-content;
  height: min-content;
  margin: 0 auto;

  & .fallback-open-window {
    height: 20px;
    padding: 0 10px 0 5px;
    font-size: 13px;
    line-height: 0.1;
    border-color: var(--knime-silver-sand);

    & svg {
      margin-left: 5px;

      @mixin svg-icon-size 12;
    }
  }

  & .open-window {
    width: 20px;
    height: 20px;
    padding: 0;
    margin: 0;
    background: transparent;
    border-left: 1px solid var(--theme-value-switch-border-color);
    border-radius: 0 100% 100% 0;

    &:hover {
      background-color: var(--theme-value-switch-background-color-hover);
    }

    & svg {
      margin-left: 3px;

      @mixin svg-icon-size 12;
    }

    /* keep the background of disabled buttons */
    &[disabled] {
      opacity: 1;

      & svg {
        opacity: 0.5;
      }
    }
  }

  & .value-switch {
    & :deep(input):checked ~ .open-window {
      background: var(--theme-value-switch-background-color-checked);

      & svg {
        stroke: var(--theme-value-switch-background-color);
      }

      &:hover {
        & svg {
          stroke: var(--theme-value-switch-background-color-checked);
        }

        background-color: var(--theme-value-switch-background-color-hover);
      }
    }

    &.has-detach-button :deep(label > span) {
      padding-right: 5px;
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
    }
  }
}
</style>
