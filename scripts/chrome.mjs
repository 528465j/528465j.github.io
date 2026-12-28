// Finds the browser for the checks and the share picture: CHROME if set, else an installed Chrome or Edge.
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const PLACES = [
  process.env.CHROME,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
];

export const chrome = () => {
  const executablePath = PLACES.find((p) => p && existsSync(p));
  if (!executablePath) throw new Error("No Chrome or Edge found. Set CHROME to the browser's path.");
  return chromium.launch({ executablePath, args: process.platform === "linux" ? ["--no-sandbox"] : [] });
};
