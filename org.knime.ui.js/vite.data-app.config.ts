import { URL, fileURLToPath } from "node:url";

import { type PluginOption, defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import sbom from "rollup-plugin-sbom";
import vueDevTools from "vite-plugin-vue-devtools";
import svgLoader from "vite-svg-loader";

// @ts-expect-error (please add error description)
import { svgoConfig } from "@knime/styles/config/svgo.config";

const envPrefix = ["KNIME_"];

export default defineConfig(({ mode }) => {
  process.env = { ...process.env, ...loadEnv(mode, process.cwd(), envPrefix) };

  return defineConfig({
    base: "./",
    envPrefix,
    build: {
      outDir: "dist/data-app",
      rollupOptions: {
        input: "data-app.html",
      },
    },
    server: {
      port: Number(process.env.KNIME_DATA_APP_PORT) || 3001,
      proxy: process.env.KNIME_BROWSER_DEV_HTTP_URL
        ? {
            "/_/api": {
              target: process.env.KNIME_BROWSER_DEV_HTTP_URL,
              changeOrigin: true,
              rewrite: (path: string) => path.replace(/^\/_\/api/, ""),
            },
          }
        : {},
    },
    plugins: [
      vue(),
      vueDevTools(),
      svgLoader({ svgoConfig }),
      sbom({
        outFormats: ["json"],
        outDir: "sbom",
        includeWellKnown: false,
        generateSerial: true,
      }),
      {
        name: "redirect-root-to-data-app",
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url === "/") {
              req.url = "/data-app.html";
            }
            next();
          });
        },
        async closeBundle() {
          const { rename } = await import("node:fs/promises");
          await rename(
            "dist/data-app/data-app.html",
            "dist/data-app/index.html",
          ).catch(() => {});
        },
      } satisfies PluginOption,
    ],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src/data-app", import.meta.url)),
        "@shared": fileURLToPath(new URL("./src/shared", import.meta.url)),
        "@api": fileURLToPath(new URL("./src/data-app/api", import.meta.url)),
      },
    },
    publicDir: false,
  });
});
