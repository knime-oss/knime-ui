import * as Vue from "vue";
import { initRPCClient } from "@shared/rpc-client";
import { createPinia } from "pinia";
import "./assets/index.css";

import { embeddingSDK } from "@knime/hub-features";

import App from "./App.vue";
import { initJobId } from "./composables/useJobId";
import { waitForEmbeddingContext } from "./environment/waitForEmbeddingContext";
import { setupLogger } from "./plugins/logger";
import { sessionHandler } from "./services/sessionHandler";
import { webResourceLocation } from "./services/webResourceLocation";
import { createStore } from "./store";

setupLogger();

try {
  const app = Vue.createApp(App);

  const embeddingContext = await waitForEmbeddingContext();

  const wsConnectionUri =
    embeddingContext.wsConnectionUri ?? embeddingContext.url;
  if (!wsConnectionUri) {
    throw new Error("Missing websocket uri");
  }

  const { ws } = initRPCClient(wsConnectionUri);

  const { jobId } = embeddingContext;
  webResourceLocation.setContext({
    jobId,
    restAPIBaseURL: embeddingContext.restApiBaseUrl,
    httpResourceUri: embeddingContext.httpResourceUri,
  });

  sessionHandler.init(ws);

  const store = createStore();

  initJobId(jobId);

  app.use(createPinia());
  app.use(store);

  // required for loading pagebuilder
  window.Vue = Vue;
  window.VUE_APP = app;

  app.mount("#app");
} catch (error) {
  consola.fatal("Failed to initialize DataApp UI", error);
  embeddingSDK.guest.sendEmbeddingFailureMessage(error);
}
