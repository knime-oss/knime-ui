/// <reference types="@knime/utils/globals.d.ts" />
/// <reference types="@knime/styles/config/svg.d.ts" />
/// <reference types="vite/client" />
/// <reference types="vite-svg-loader" />

// For more info on this env variables see .env.example
interface ImportMetaEnv {
  readonly KNIME_APP_PORT: string;
  readonly KNIME_LOG_LEVEL: string;

  readonly KNIME_BROWSER_DEV_MODE_EMBEDDED: string;
  readonly KNIME_BROWSER_DEV_WS_URL: string;
  readonly KNIME_BROWSER_DEV_HTTP_URL: string;

  readonly KNIME_CANVAS_DEBUG: string;

  readonly KNIME_HUB_API_URL: string;
  readonly KNIME_HUB_AUTH_USER: string;
  readonly KNIME_HUB_AUTH_PASS: string;

  readonly KNIME_USE_LOCAL_PAGEBUILDER: string;
  readonly KNIME_LOCAL_PAGEBUILDER_RELATIVE_PATH: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
