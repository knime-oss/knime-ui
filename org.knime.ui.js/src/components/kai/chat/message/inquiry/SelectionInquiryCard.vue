<script setup lang="ts">
import { computed, ref, watch } from "vue";

import { KdsTextInput } from "@knime/kds-components";

import {
  KaiInquiry,
  type KaiInquiry as KaiInquiryType,
} from "@/api/gateway-api/generated-api";
import type { ChainType, InquiryResponsePayload } from "@/store/ai/types";

import InquiryActionButtons from "./InquiryActionButtons.vue";
import InquiryHeader from "./InquiryHeader.vue";
import MultipleChoiceSelection from "./MultipleChoiceSelection.vue";
import SingleChoiceSelection from "./SingleChoiceSelection.vue";
import { useInquiryLifecycle } from "./useInquiryLifecycle";

/**
 * The freeform option is appended to the list of options received from the BE
 * and stripped out before submission.
 */
const FREEFORM_OPTION = {
  id: "reserved::freeform",
  label: "Type your own answer",
} as const;

type Props = {
  inquiry: KaiInquiryType;
  chainType: ChainType;
};

const props = defineProps<Props>();

const isSingleChoice =
  props.inquiry.inquiryType === KaiInquiry.InquiryTypeEnum.SingleChoice;

// Radio group starts with the first element selected, checkbox group with nothing selected
const selectedOptionIds = ref<string[]>(
  isSingleChoice ? [props.inquiry.options[0].id] : [],
);
const freeformText = ref("");

const isFreeformSelected = computed(() =>
  selectedOptionIds.value.includes(FREEFORM_OPTION.id),
);

const canConfirm = computed(() => {
  const hasSelection = selectedOptionIds.value.length > 0;
  const hasFreeformInput =
    !isFreeformSelected.value || freeformText.value.trim().length > 0;

  return hasSelection && hasFreeformInput;
});

// Map from API shape to shape acceptable by radio/checkbox groups
const optionValues = computed(() => [
  ...props.inquiry.options.map((option) => ({
    id: option.id,
    text: option.label,
    helperText: option.helperText,
  })),
  { id: FREEFORM_OPTION.id, text: FREEFORM_OPTION.label },
]);

const skipPayload: InquiryResponsePayload = {
  chainType: props.chainType,
  selectedOptionIds: [],
};

const { countdownSuffix, respond } = useInquiryLifecycle({
  timeoutSeconds: props.inquiry.timeoutSeconds,
  inactionPayload: skipPayload,
});

const skipLabel = computed(() => `Skip${countdownSuffix.value}`);

const skip = () => respond(skipPayload);

const confirm = () => {
  if (!canConfirm.value) {
    return;
  }

  const cleanedIds = selectedOptionIds.value.filter(
    (id) => id !== FREEFORM_OPTION.id,
  );

  const payload: InquiryResponsePayload = {
    chainType: props.chainType,
    selectedOptionIds: cleanedIds,
  };

  if (isFreeformSelected.value) {
    payload.freeformInput = freeformText.value.trim();
  }

  respond(payload);
};

const freeformInputRef = ref<{ focus(): void }>();

// Focus on the freeform input field so that the user can start typing right away
watch(
  isFreeformSelected,
  (selected) => {
    if (selected) {
      freeformInputRef.value?.focus();
    }
  },
  // this ensures the v-if has rendered the freeform input before we focus it
  { flush: "post" },
);

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === "Enter") {
    event.preventDefault();
    confirm();
  } else if (event.key === "Escape") {
    event.preventDefault();
    skip();
  }
};
</script>

<template>
  <div class="card-container" @keydown="handleKeydown">
    <InquiryHeader :title="inquiry.title" :description="inquiry.description" />

    <div class="body">
      <SingleChoiceSelection
        v-if="isSingleChoice"
        v-model:selected-option-ids="selectedOptionIds"
        :possible-values="optionValues"
      />
      <MultipleChoiceSelection
        v-else
        v-model:selected-option-ids="selectedOptionIds"
        :possible-values="optionValues"
      />

      <div v-if="isFreeformSelected">
        <KdsTextInput
          ref="freeformInputRef"
          v-model="freeformText"
          aria-label="Freeform response"
          placeholder="Type your answer..."
        />
      </div>
    </div>

    <InquiryActionButtons
      primary-label="Confirm"
      :secondary-label="skipLabel"
      :primary-disabled="!canConfirm"
      @primary="confirm"
      @secondary="skip"
    />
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

.body {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}
</style>
