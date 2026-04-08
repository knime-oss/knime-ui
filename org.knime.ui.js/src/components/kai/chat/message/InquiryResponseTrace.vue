<script setup lang="ts">
import { computed } from "vue";

import CircleCheckIcon from "@knime/styles/img/icons/circle-check.svg";
import LenseCheckIcon from "@knime/styles/img/icons/lense-check.svg";

import { KaiInquiry } from "@/api/gateway-api/generated-api";
import type { InquiryTrace } from "@/store/ai/types";

type Props = {
  trace: InquiryTrace;
};

const props = defineProps<Props>();

const isPermission = computed(
  () =>
    props.trace.inquiry.inquiryType === KaiInquiry.InquiryTypeEnum.Permission,
);

const applySuffix = (label: string) => {
  if (!props.trace.suffix) {
    return label;
  }

  return `${label} (${props.trace.suffix})`;
};

const selectedOptionLabels = computed(() => {
  if (
    props.trace.selectedOptionIds.length === 0 &&
    !props.trace.freeformInput
  ) {
    return [applySuffix("Skipped")];
  }

  const labels = props.trace.selectedOptionIds.map(
    (id) =>
      props.trace.inquiry.options.find((opt) => opt.id === id)?.label || id,
  );

  if (props.trace.freeformInput) {
    labels.push(props.trace.freeformInput);
  }

  return labels.map(applySuffix);
});
</script>

<template>
  <div class="inquiry-response-trace">
    <CircleCheckIcon v-if="isPermission" class="icon" />
    <LenseCheckIcon v-else class="icon" />

    <div class="text">
      <span class="title">{{ trace.inquiry.title }}</span>
      <span class="selection-label">
        <span v-for="(label, index) in selectedOptionLabels" :key="index">
          {{ label }}
        </span>
      </span>
    </div>
  </div>
</template>

<style lang="postcss" scoped>
@import url("@/assets/mixins.css");

.inquiry-response-trace {
  display: grid;
  grid-template-columns: 10px 1fr;
  gap: var(--kds-spacing-container-0-5x);
  align-items: start;
  font-size: 13px;
  color: var(--knime-dove-gray);

  & .icon {
    @mixin svg-icon-size 14;

    stroke: var(--knime-dove-gray);
  }

  & .text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  & .title {
    min-width: 0;
    font-size: 11px;
    line-height: 14px;
  }

  & .selection-label {
    display: flex;
    flex-direction: column;
    font-size: 9px;
    line-height: 14px;
  }
}
</style>
