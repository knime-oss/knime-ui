<script setup lang="ts">
import { type Component, computed } from "vue";

import {
  KaiInquiry,
  type KaiInquiry as KaiInquiryType,
} from "@/api/gateway-api/generated-api";
import type { ChainType } from "@/store/ai/types";

import PermissionInquiryCard from "./PermissionInquiryCard.vue";
import SelectionInquiryCard from "./SelectionInquiryCard.vue";

type Props = {
  inquiry: KaiInquiryType;
  chainType: ChainType;
};

const props = defineProps<Props>();

const getInquiryComponent = (
  inquiryType: KaiInquiry.InquiryTypeEnum,
): Component => {
  switch (inquiryType) {
    case KaiInquiry.InquiryTypeEnum.SingleChoice:
    case KaiInquiry.InquiryTypeEnum.MultipleChoice:
      return SelectionInquiryCard;
    case KaiInquiry.InquiryTypeEnum.Permission:
      return PermissionInquiryCard;
    default: {
      const _exhaustiveCheck: never = inquiryType;
      return _exhaustiveCheck;
    }
  }
};

const inquiryComponent = computed(() =>
  getInquiryComponent(props.inquiry.inquiryType),
);
</script>

<template>
  <Component
    :is="inquiryComponent"
    :inquiry="props.inquiry"
    :chain-type="props.chainType"
  />
</template>
