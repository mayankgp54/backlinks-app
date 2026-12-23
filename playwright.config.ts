import { execSync } from "node:child_process";

import { defineConfig, devices } from "@playwright/test";

function portOpen(port: number) {
  try {
    execSync(
      `node -e "const n=require('net');const s=n.connect(${port},'127.0.0.1');s.on('connect',()=>{s.end();process.exit(0)});s.on('error',()=>process.exit(1));"`,
      { stdio: "ignore", timeout: 2000 },
    );
    return true;
  } catch {
    return false;
  }
}

function resolveBaseURL() {
  if (process.env.PLAYWRIGHT_BASE_URL) return process.env.PLAYWRIGHT_BASE_URL;
  for (const port of [3000, 3001, 3002]) {
    if (portOpen(port)) return `http://localhost:${port}`;
  }
  return "http://localhost:3000";
}

const baseURL = resolveBaseURL();

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run dev",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
