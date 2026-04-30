<script lang="ts">
export default {
  props: {
    percentage: {
      type: Number,
      required: false,
      default: null,
    },
  },
  computed: {
    progressStyle() {
      return isNaN(this.percentage) || this.percentage < 1
        ? "width:1%;"
        : `width:${this.percentage}%;`;
    },
  },
};
</script>

<template>
  <div class="bar-wrapper">
    <div class="bar" :style="progressStyle" />
  </div>
</template>

<style lang="postcss" scoped>
.bar-wrapper {
  position: absolute;
  top: -5px;
  left: 0;
  display: flex;
  align-items: flex-start;
  width: 100%;
  height: 10px;
}

.bar {
  max-width: 100%;
  height: 100%;
  background-color: var(--theme-slider-background-color);
  border-radius: var(--theme-slider-border-radius);
  transition: width 1s;
}
</style>
