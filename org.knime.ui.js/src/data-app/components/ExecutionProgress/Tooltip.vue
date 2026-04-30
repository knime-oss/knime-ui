<template>
  <div class="wrapper" tabindex="0">
    <div class="tooltip">
      <slot name="tooltip" />
    </div>
    <slot />
  </div>
</template>

<style lang="postcss" scoped>
.wrapper {
  position: relative;
  display: inline-block;

  & .tooltip,
  &::after {
    position: absolute;
    top: -10px;
    left: 50%;
    z-index: 10000;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.3s;
    transition-delay: 0.2s;
  }

  & .tooltip {
    min-width: 50px;
    padding: 4px 6px;
    font-size: 11px;
    font-weight: normal;
    line-height: 18px;
    color: var(--theme-tooltip-foreground-color);
    white-space: nowrap;
    background-color: var(--theme-tooltip-background-color);
    box-shadow: 1px 1px 4px 0 var(--knime-gray-dark-semi);
    transform: translateX(-50%) translateY(-100%);
  }

  &::after {
    width: 0;
    height: 0;
    content: " ";
    border-top: 8px solid var(--knime-masala);
    border-right: 8px solid transparent;
    border-left: 8px solid transparent;
    transform: translateX(-50%);
  }

  &:focus,
  &:hover {
    &::after,
    & .tooltip {
      opacity: 1;
    }
  }

  &:focus {
    outline: 0;
  }
}
</style>
