import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

const edgeCandidates = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];
const installedEdge = edgeCandidates.find((candidate) => existsSync(candidate));
const channel = process.env.PLAYWRIGHT_CHANNEL || (installedEdge ? "msedge" : undefined);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  reporter: "line",
  use: {
    headless: true,
    channel,
    viewport: { width: 1100, height: 900 },
    locale: "ru-RU",
    colorScheme: "dark",
    trace: "retain-on-failure",
  },
});
