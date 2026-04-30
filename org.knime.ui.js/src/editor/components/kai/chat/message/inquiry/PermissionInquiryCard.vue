<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

import { KdsCheckbox } from "@knime/kds-components";

import { KaiInquiry, KaiInquiryOption } from "@/api/gateway-api/generated-api";
import {
  type ActionPermission,
  useAISettingsStore,
} from "@/store/ai/aiSettings";
import type { ChainType } from "@/store/ai/types";

import InquiryActionButtons from "./InquiryActionButtons.vue";
import InquiryHeader from "./InquiryHeader.vue";
import { useInquiryLifecycle } from "./useInquiryLifecycle";

type Props = {
  inquiry: KaiInquiry;
  chainType: ChainType;
};

const props = defineProps<Props>();

const aiSettingsStore = useAISettingsStore();

const isRememberChoiceChecked = ref(false);

const isPermissionOption = (optionId: string): optionId is ActionPermission =>
  optionId === "allow" || optionId === "deny";

const actionBeingPermitted = computed(
  () => props.inquiry.metadata?.actionId as string,
);

const primaryOption = computed(
  () =>
    props.inquiry.options.find(
      (opt) => opt.style === KaiInquiryOption.StyleEnum.Primary,
    )!,
);
const secondaryOption = computed(
  () =>
    props.inquiry.options.find(
      (opt) => opt.style === KaiInquiryOption.StyleEnum.Secondary,
    )!,
);
const timeoutOption = computed(
  () =>
    props.inquiry.options.find(
      (opt) => opt.id === props.inquiry.defaultOptionId,
    ) ?? secondaryOption.value,
);

const { countdownSuffix, respond } = useInquiryLifecycle({
  timeoutSeconds: props.inquiry.timeoutSeconds,
  inactionPayload: {
    chainType: props.chainType,
    selectedOptionIds: [timeoutOption.value.id],
  },
});

const primaryLabel = computed(
  () =>
    primaryOption.value.label +
    (timeoutOption.value === primaryOption.value ? countdownSuffix.value : ""),
);

const secondaryLabel = computed(
  () =>
    secondaryOption.value.label +
    (timeoutOption.value === secondaryOption.value
      ? countdownSuffix.value
      : ""),
);

const handlePermissionDecision = async (optionId: string) => {
  const shouldRememberChoice =
    isRememberChoiceChecked.value &&
    isPermissionOption(optionId) &&
    Boolean(actionBeingPermitted.value);

  if (shouldRememberChoice) {
    await aiSettingsStore.setPermissionForActionForActiveProject(
      actionBeingPermitted.value,
      optionId,
    );
  }

  respond({
    chainType: props.chainType,
    selectedOptionIds: [optionId],
    ...(shouldRememberChoice && { suffix: "Saved" }),
  });
};

// Focus the "Allow" button on render so that the user can proceed quickly by pressing "Enter"
const actionButtonsRef = ref<InstanceType<typeof InquiryActionButtons>>();
onMounted(() => {
  actionButtonsRef.value?.focusPrimary();
});

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === "Enter") {
    event.preventDefault();
    handlePermissionDecision(primaryOption.value.id);
  } else if (event.key === "Escape") {
    event.preventDefault();
    handlePermissionDecision(secondaryOption.value.id);
  }
};
</script>

<template>
  <div class="card-container" @keydown="handleKeydown">
    <InquiryHeader :title="inquiry.title" :description="inquiry.description" />

    <InquiryActionButtons
      ref="actionButtonsRef"
      :primary-label="primaryLabel"
      :secondary-label="secondaryLabel"
      @primary="handlePermissionDecision(primaryOption.id)"
      @secondary="handlePermissionDecision(secondaryOption.id)"
    >
      <KdsCheckbox
        v-model="isRememberChoiceChecked"
        label="Remember choice"
        sub-text="This will be saved for the current workflow"
      />
    </InquiryActionButtons>
  </div>
</template>

<style lang="postcss" scoped>
.card-container {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding-top: var(--space-6);
  padding-bottom: var(--space-6);
  background-color: var(--knime-white);
  border-radius: 5px;
}
</style>
