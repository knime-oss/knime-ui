<script>
export default {
  computed: {
    jobId() {
      return this.$store.state.wizardExecution.job?.id;
    },
  },
  methods: {
    buildReportDownloadURL(format) {
      return this.$store.getters["api/reportDownloadLink"]({ format });
    },
  },
};
</script>

<template>
  <div class="grid-container">
    <div class="grid-item-12">
      <iframe title="report" :src="buildReportDownloadURL('HTML')" />
    </div>
  </div>
</template>

<style lang="postcss" scoped>
iframe {
  width: 100%;
  height: calc(100vh - 312px);
  min-height: 300px;
  border: none;
}
</style>
