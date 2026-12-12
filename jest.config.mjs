import nextJest from "next/jest.js";

// Plain JS, not jest.config.ts: a .ts config needs ts-node on Node 20
// (what CI runs), and only loads without it on Node versions that strip
// types natively -- which is why it passed locally on Node 24 and failed
// in CI.

const createJestConfig = nextJest({
  // next/jest reads next.config.ts and .env files for the test environment
  dir: "./",
});

/** @type {import("jest").Config} */
const config = {
  testEnvironment: "jsdom",
  globalSetup: "<rootDir>/jest.global-setup.js",
  setupFiles: ["<rootDir>/jest.setup.ts"],
  coveragePathIgnorePatterns: ["node_modules"],
  // .claude/ holds other Claude Code sessions' worktrees -- stale copies of
  // this repo whose tests would otherwise run (and fail) alongside these.
  testPathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/", "<rootDir>/.claude/"],
  modulePathIgnorePatterns: ["<rootDir>/.claude/"],
};

export default createJestConfig(config);
