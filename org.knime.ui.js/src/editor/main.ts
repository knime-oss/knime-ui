import { createApp } from "vue";
import { createPinia } from "pinia";

import { embeddingSDK } from "@knime/hub-features";
import { useKdsLegacyMode } from "@knime/kds-components";

import { initBrowserBackend, initDesktopBackend } from "./api/init";
import KnimeUI from "./components/KnimeUI.vue";
import {
  initGlobalEnvProperty,
  isBrowser,
  runInEnvironment,
} from "./environment";
import { waitForEmbeddingContext } from "./environment/waitForEmbeddingContext";
import { initPlugins } from "./plugins";
import { setupLogger } from "./plugins/logger";
import { getToastsProvider } from "./plugins/toasts";
import { router } from "./router/router";
import { setupAnalyticsService } from "./services/analytics";
import "./assets/index.css";
import { registerAPIEventHandlers } from "./services/apiEventHandler";
import { sessionHandler } from "./services/sessionHandler";
import { webResourceLocation } from "./services/webResourceLocation";

// Setup logger for production
setupLogger();

// Set legacy mode class for KNIME Design System - should be done early to avoid flickering
useKdsLegacyMode(true);

try {
  const toastServiceProvider = getToastsProvider();
  const toastPlugin = toastServiceProvider.getToastServicePlugin();

  // Create Vue app
  const app = createApp(KnimeUI);

  // initialize pinia stores
  const pinia = createPinia();
  app.use(pinia);

  // use before other plugins so that $toast is available on the app instance
  app.use(toastPlugin);

  await runInEnvironment({
    DESKTOP: () => {
      initDesktopBackend();
      return Promise.resolve();
    },
    BROWSER: async () => {
      const embeddingContext = await waitForEmbeddingContext();
      const wsConnectionUri =
        embeddingContext.wsConnectionUri ?? embeddingContext.url;
      if (!wsConnectionUri) {
        throw new Error("Missing websocket uri");
      }
      const { ws } = initBrowserBackend(wsConnectionUri);

      webResourceLocation.setContext({
        jobId: embeddingContext.jobId,
        httpResourceUri: embeddingContext.httpResourceUri,
        restAPIBaseURL: embeddingContext.restApiBaseUrl,
      });

      if (embeddingContext.analytics?.enabled) {
        setupAnalyticsService({ jobId: embeddingContext.jobId });
      }

      sessionHandler.init(ws);
    },
  });

  // Enable easier store debugging while on dev
  if (import.meta.env.DEV) {
    window.router = router;
    window.store = pinia;
    window.toast = toastServiceProvider;
    app.config.performance = true;
  }

  app.use(router);

  registerAPIEventHandlers(router, toastServiceProvider);

  // Init plugins, provide store and router
  initPlugins({ app, router });
  initGlobalEnvProperty(app);

  app.mount("#app");
} catch (error) {
  consola.fatal("Failed to initialize application", error);

  if (isBrowser()) {
    embeddingSDK.guest.sendEmbeddingFailureMessage(
      new Error("Failed to initialize application"),
    );
  }
}
