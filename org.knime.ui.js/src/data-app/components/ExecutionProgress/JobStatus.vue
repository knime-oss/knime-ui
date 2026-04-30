<script lang="ts">
export default {
  props: {
    title: {
      type: String,
      required: true,
    },
  },
};
</script>

<template>
  <div>
    <section class="headline">
      <div class="grid-container">
        <div class="grid-item-12 title">
          <h3>{{ title }}</h3>
        </div>
      </div>
    </section>
    <section class="progress grid-container">
      <div class="grid-item-12">
        <div class="info grid-item-8">
          <slot name="status" />
        </div>
        <div class="graph grid-item-8">
          <slot name="graph" />
        </div>
        <div class="text info grid-item-8">
          <slot name="text" />
        </div>
      </div>
    </section>
  </div>
</template>

<style lang="postcss" scoped>
h5 {
  margin: 70px 0;
  font-family: var(--theme-headlines-font-family);
  font-weight: var(--theme-headlines-font-weight);
  color: var(--theme-headlines-color);
}

.headline {
  position: relative;
  left: calc((100% - 100vw) / 2);
  width: 100vw;
  background-color: var(--knime-gray-ultra-light);
}

.title {
  margin: 40px 0;
  text-align: center;

  & h3 {
    margin-bottom: 20px;
  }
}

.progress {
  margin-top: 60px;
}

.info {
  display: flex;
  align-items: center;
  margin-right: auto;
  margin-left: auto;
}

.graph {
  position: relative;
  display: flex;
  padding-bottom: 5px;
  margin-top: 40px;
  margin-right: auto;
  margin-left: auto;

  &::before {
    position: absolute;
    top: -1px;
    right: 0;
    width: 100%;
    content: "";
    border-top: 1px solid var(--knime-silver-sand);
  }
}

@media only screen and (width <= 900px) {
  .progress {
    width: 80%;
  }
}
</style>
