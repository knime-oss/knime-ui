<script setup lang="ts">
import { KdsAvatar } from "@knime/kds-components";

const message = "This is a placeholder message.";
</script>

<template>
  <div class="input-message">
    <div class="container">
      <div class="text-block">
        <p class="message">{{ message }}</p>
      </div>
    </div>
    <div class="avatar-wrapper">
      <KdsAvatar size="xlarge" initials="U" />
    </div>
  </div>
</template>

<style lang="postcss" scoped>
.input-message {
  display: flex;
  gap: var(--kds-spacing-container-0-5x);
  align-items: flex-start;
  width: 100%;

  .container {
    display: flex;
    flex: 1 0 0;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
    padding-left: var(--kds-spacing-container-0-25x);
    background-color: var(--kds-color-surface-muted);
    border-radius: var(--kds-border-radius-container-0-50x);

    .text-block {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: var(--kds-spacing-container-0-5x);

      .message {
        flex: 1 0 0;
        min-width: 0;
        margin: 0;
        overflow: hidden;
        font: var(--kds-font-base-body-medium);
        color: var(--kds-color-text-and-icon-neutral);
        word-break: normal;
        overflow-wrap: break-word;
      }
    }
  }

  .avatar-wrapper {
    display: flex;
    flex-shrink: 0;
    align-items: flex-end;
    align-self: stretch;
    padding-bottom: var(--kds-spacing-container-0-37x);
  }
}
</style>
