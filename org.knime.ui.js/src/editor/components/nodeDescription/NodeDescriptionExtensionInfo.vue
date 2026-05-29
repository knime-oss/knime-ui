<script setup lang="ts">
import KNIMETriangleIcon from "@knime/styles/img/KNIME_Triangle.svg";
import ExtensionIcon from "@knime/styles/img/icons/extension.svg";

import type { Extension } from "@/api/gateway-api/generated-api";

type Props = {
  extension: Extension;
};

defineProps<Props>();
</script>

<template>
  <div v-if="extension && extension.vendor" class="extension-info">
    <div class="header">
      <ExtensionIcon class="icon" />
      <span>Extension</span>
    </div>

    <div class="extension-name">
      {{ extension.name }}
    </div>

    <div class="extension-vendor">
      provided by {{ extension.vendor.name }}
      <KNIMETriangleIcon v-if="extension.vendor.isKNIME" class="knime-icon" />
    </div>
  </div>
</template>

<style lang="postcss" scoped>
@import url("@/assets/mixins.css");

.extension-info {
  & > .header {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
    font-size: 16px;
    font-weight: 700;
    line-height: 150%;

    & span {
      margin-left: 5px;
    }

    & .icon {
      @mixin svg-icon-size 18;
    }
  }

  & .extension-name,
  & .extension-vendor {
    font-size: 13px;
    line-height: 150%;

    & .knime-icon {
      @mixin svg-icon-size 18;

      fill: var(--knime-dove-gray);
    }
  }

  & .extension-name {
    font-weight: 700;
  }
}
</style>
