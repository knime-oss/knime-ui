import { fileURLToPath } from "url";

import { defineConfig } from "vitest/config";

import viteCfg from "./vite.editor.config";

export default defineConfig((env) => {
  return {
    ...viteCfg(env),

    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src/editor", import.meta.url)),
        "@api": fileURLToPath(
          new URL("./src/editor/api/__mocks__", import.meta.url),
        ),
        "@shared": fileURLToPath(new URL("./src/shared", import.meta.url)),
      },
    },

    test: {
      include: ["**/__tests__/*.test.{js,mjs,cjs,ts,mts,cts}"],
      setupFiles: ["src/editor/test/setup"],
      environment: "jsdom",
      testTimeout: 30000,
      reporters: ["default", "junit"],

      environmentMatchGlobs: [
        ["src/shared/**", "node"],
        ["src/data-app/**", "node"],
      ],

      server: {
        deps: {
          inline: [/@knime\/kds-components/, /@knime\/product-features/],
        },
      },

      coverage: {
        provider: "v8",
        all: true,
        reportsDirectory: "test-results",
        reporter: ["lcov"],
        exclude: [
          "test-results",
          "src/editor/test",
          "target",
          "bin",
          "buildtools",
          ".history",
          "src/editor/main.ts",
          "src/editor/router/index.js",
          "src/editor/plugins/index.js",
          "src/editor/plugins/constants.js",
          "src/editor/store/index.js",
          "coverage/**",
          "dist/**",
          "**/*.d.ts",
          "**/__tests__/**",
          "**/{vite,vitest}.config.{js,cjs,mjs,ts}",
          "**/.{eslint,prettier,stylelint}rc.{js,cjs,yml}",
        ],
      },
      outputFile: {
        // needed for Bitbucket Pipeline
        // see https://support.atlassian.com/bitbucket-cloud/docs/test-reporting-in-pipelines/
        junit: "test-results/junit.xml",
      },
    },
  };
});
