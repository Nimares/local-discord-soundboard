import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const strict = process.argv.includes("--strict");

const requiredChecks = [
  commandCheck("Node.js", "node", ["--version"], "Install Node.js before running desktop build commands."),
  commandCheck("npm", "npm", ["--version"], "Install npm with Node.js."),
  packageCheck("@tauri-apps/cli", "node_modules/@tauri-apps/cli", "Run `npm install` to install the local Tauri CLI."),
  commandCheck("Rust compiler", "rustc", ["--version"], "Install Rust with rustup."),
  commandCheck("Cargo", "cargo", ["--version"], "Install Rust/Cargo with rustup.")
];

const platformChecks = platformPrerequisiteChecks();
const checks = [...requiredChecks, ...platformChecks];

console.log("Desktop prerequisite report\n");
for (const check of checks) {
  const marker = check.ok ? "ok" : check.required ? "missing" : "note";
  console.log(`${marker}: ${check.label}${check.detail ? ` - ${check.detail}` : ""}`);
  if (!check.ok && check.fix) {
    console.log(`  ${check.fix}`);
  }
}

const missingRequired = checks.filter((check) => check.required && !check.ok);
if (missingRequired.length) {
  console.log(`\n${missingRequired.length} required desktop prerequisite${missingRequired.length === 1 ? "" : "s"} missing.`);
  if (strict) {
    process.exit(1);
  }
} else {
  console.log("\nRequired desktop prerequisites are present.");
}

function commandCheck(label, command, args, fix) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    encoding: "utf8",
    shell: false
  });

  const output = `${result.stdout || ""}${result.stderr || ""}`.trim().split("\n")[0] || "";
  return {
    label,
    ok: !result.error && result.status === 0,
    required: true,
    detail: output || (result.error ? result.error.message : ""),
    fix
  };
}

function packageCheck(label, packagePath, fix) {
  const packageJsonPath = join(process.cwd(), packagePath, "package.json");
  if (!existsSync(packageJsonPath)) {
    return {
      label,
      ok: false,
      required: true,
      detail: "not installed",
      fix
    };
  }

  const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8"));
  return {
    label,
    ok: true,
    required: true,
    detail: packageJson.version ? `v${packageJson.version}` : "installed",
    fix
  };
}

function platformPrerequisiteChecks() {
  if (process.platform === "darwin") {
    return [
      commandCheck("Xcode command line tools", "xcode-select", ["-p"], "Install Xcode command line tools for macOS Tauri builds.")
    ];
  }

  if (process.platform === "win32") {
    return [
      {
        label: "Microsoft build tools and WebView2 runtime",
        ok: true,
        required: false,
        detail: "manual check required on Windows",
        fix: "Install the Tauri Windows prerequisites before running `npm run desktop:build`."
      }
    ];
  }

  return [
    {
      label: "Linux desktop builds",
      ok: true,
      required: false,
      detail: "not a first-class v1 target",
      fix: ""
    }
  ];
}
