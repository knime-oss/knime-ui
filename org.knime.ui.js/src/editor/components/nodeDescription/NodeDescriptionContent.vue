<script setup lang="ts">
import { computed } from "vue";

import { TypedText } from "@/api/gateway-api/generated-api";
import MetadataDescription from "@/components/workflowMetadata/MetadataDescription.vue";

import DescriptionText from "./DescriptionText.vue";

type Props = {
  description: string | TypedText | undefined;

  isComponent?: boolean;
};

const props = withDefaults(defineProps<Props>(), { isComponent: false });

const isComponentNodeDescription = (
  data: Props["description"],
): data is TypedText => {
  return (
    props.isComponent &&
    typeof data === "object" &&
    typeof data.value === "string"
  );
};

const descriptionText = computed(() => {
  return isComponentNodeDescription(props.description)
    ? props.description?.value ?? ""
    : props.description ?? "";
});

const isLegacyDescription = computed(() => {
  return isComponentNodeDescription(props.description)
    ? props.description?.contentType === TypedText.ContentTypeEnum.Plain
    : false;
});
</script>

<template>
  <!-- use the same component as in project metadata to avoid different rendering -->
  <MetadataDescription
    v-if="isComponent"
    :original-description="descriptionText"
    :model-value="descriptionText"
    :is-legacy="isLegacyDescription"
  />

  <DescriptionText
    v-else
    class="node-description-html"
    :value="descriptionText"
    render-as-html
  />
</template>
