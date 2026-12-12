import { defineConfig } from "cypress";

export default defineConfig({
  defaultBrowser: "chrome",
  watchForFileChanges: false,
  defaultCommandTimeout: 15000,
  requestTimeout: 15000,
  e2e: {
    setupNodeEvents(on, config) {
      // implement node event listeners here
    },
  },
});
