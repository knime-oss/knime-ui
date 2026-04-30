import { URL, fileURLToPath } from "node:url";

import { type PluginOption, ProxyOptions, defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import { ViteUserConfig } from "vitest/config";
import sbom from "rollup-plugin-sbom";
import svgLoader from "vite-svg-loader";

// @ts-expect-error (please add error description)
import { svgoConfig } from "@knime/styles/config/svgo.config";

import { pagebuilderProxyVitePlugin } from "./pagebuilder-proxy-vite-plugin.js";
// TODO: replace with app.component calls
// @ts-expect-error (please add error description)
import { isCustomElement } from "./src/editor/vue3-pixi/index";

const envPrefix = ["KNIME_"];

export default defineConfig(({ mode }) => {
  process.env = { ...process.env, ...loadEnv(mode, process.cwd(), envPrefix) };

  const canSetupDevProxy =
    process.env.KNIME_HUB_AUTH_USER &&
    process.env.KNIME_HUB_AUTH_PASS &&
    process.env.KNIME_HUB_API_URL;

  const devServerHubApiProxy = canSetupDevProxy
    ? ({
        "/_/api": {
          target: process.env.KNIME_HUB_API_URL,
          changeOrigin: true,
          auth: `${process.env.KNIME_HUB_AUTH_USER}:${process.env.KNIME_HUB_AUTH_PASS}`,
          rewrite: (path) => path.replace(/^\/_\/api/, ""),
        },
      } satisfies Record<string, ProxyOptions>)
    : undefined;

  const config: ViteUserConfig = {
    envPrefix,
    plugins: [
      vue({
        template: {
          compilerOptions: { isCustomElement },
        },
      }),
      svgLoader({ svgoConfig }),
      // TODO: enable once it's compatible with the WebGL canvas
      // vueDevTools(),
      sbom({
        outFormats: ["json"],
        outDir: "sbom",
        includeWellKnown: false,
        generateSerial: true,
      }),
      mode === "development" &&
        process.env.KNIME_USE_LOCAL_PAGEBUILDER === "true" &&
        pagebuilderProxyVitePlugin(
          process.env.KNIME_LOCAL_PAGEBUILDER_RELATIVE_PATH,
        ),
      {
        name: "redirect-root-to-editor",
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url === "/") {
              req.url = "/editor.html";
            }
            next();
          });
        },
        async closeBundle() {
          const { rename } = await import("node:fs/promises");
          await rename(
            "dist/editor/editor.html",
            "dist/editor/index.html",
          ).catch(() => {});
        },
      } satisfies PluginOption,
    ].filter(Boolean),

    build: {
      target: "esnext",
      outDir: "dist/editor",
      rollupOptions: {
        input: "editor.html",
      },
    },

    // TODO: remove this when we have builds for that libs, without them the optimizer can break things
    optimizeDeps: {
      exclude: [
        "@knime/components",
        "@knime/rich-text-editor",
        "@knime/utils",
        "@knime/virtual-tree",
      ],
    },

    server: {
      port: Number(process.env.KNIME_EDITOR_PORT) || 3000,
      watch: {
        ignored: ["**/test-results/**"],
      },
      proxy: devServerHubApiProxy,

      // required for performance.measureUserAgentSpecificMemory to work
      headers: {
        "Cross-Origin-Embedder-Policy": "require-corp",
        "Cross-Origin-Opener-Policy": "same-origin",
      },
    },

    base: "./",

    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src/editor", import.meta.url)),
        "@api": fileURLToPath(new URL("./src/editor/api", import.meta.url)),
        "@shared": fileURLToPath(new URL("./src/shared", import.meta.url)),
      },
    },
  };

  return config;
});
