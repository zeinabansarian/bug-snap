import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],

  vite: () => ({
    plugins: [tailwindcss()],
  }),

  manifest: {
    name: "BugSnap",
    short_name: "BugSnap",

    description:
      "Capture bugs, collect diagnostics, and create detailed bug reports.",

    version: "0.1.0",

    minimum_chrome_version: "118",

    permissions: [
      "activeTab",
      "storage",
      "debugger",
    ],
  },
});