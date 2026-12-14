import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Tests du site : composants React rendus dans jsdom, API simulée au niveau de
// fetch (test/fake-api.ts). La logique des composants est testée pour de vrai.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: { modules: { classNameStrategy: "non-scoped" } },
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      // types.ts ne contient que des types TypeScript : aucun code exécuté.
      exclude: ["src/**/*.test.{ts,tsx}", "src/lib/types.ts"],
      reporter: ["text-summary", "text", "html"],
      // Seuils du kit TaskD : ne jamais les baisser, ajouter des tests.
      thresholds: { lines: 80, branches: 75, functions: 80 },
    },
  },
});
