import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const requireDesktop = process.argv.includes("--desktop");

function runStep(label, command, args, options = {}) {
  console.log(`\n> ${label}`);
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    stdio: "inherit",
    shell: false,
    ...options,
  });

  if (result.error) {
    throw new Error(`${label} failed to start: ${result.error.message}`);
  }

  if (result.status !== 0) {
    throw new Error(`${label} exited with status ${result.status}`);
  }
}

function hasCommand(command, args = ["--version"]) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    stdio: "ignore",
    shell: false,
  });

  return !result.error && result.status === 0;
}

function validateJson(label, path) {
  console.log(`\n> ${label}`);
  JSON.parse(readFileSync(path, "utf8"));
  console.log(`${path} ok`);
}

function reportSkippedDesktopCheck(message) {
  if (requireDesktop) {
    throw new Error(message);
  }

  console.log(`\n> Desktop prerequisite check`);
  console.log(`Skipped: ${message}`);
  console.log("Run `npm run verify:release:desktop` on a machine with Rust, Cargo, and Tauri prerequisites installed.");
}

try {
  runStep("JavaScript syntax checks", "npm", ["run", "check"]);
  runStep("Unit checks", "npm", ["test"]);
  runStep("Static web build", "npm", ["run", "build:web"]);
  validateJson("Tauri app config", "src-tauri/tauri.conf.json");
  validateJson("Tauri capability config", "src-tauri/capabilities/default.json");
  runStep(
    "Desktop prerequisite report",
    "node",
    ["scripts/check-desktop-prereqs.mjs", ...(requireDesktop ? ["--strict"] : [])]
  );

  if (!hasCommand("cargo")) {
    reportSkippedDesktopCheck("Cargo is not installed.");
  } else {
    runStep("Tauri Rust check", "cargo", ["check", "--manifest-path", "src-tauri/Cargo.toml"]);
  }

  console.log("\nRelease verification complete.");
} catch (error) {
  console.error(`\nRelease verification failed: ${error.message}`);
  process.exit(1);
}
