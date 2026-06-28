import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const paths = process.argv.slice(2);

if (!paths.length) {
  console.log("Usage: npm run checksum:artifacts -- <file-or-directory> [...]");
  console.log("Example: npm run checksum:artifacts -- src-tauri/target/release/bundle");
  process.exit(0);
}

const files = paths.flatMap((path) => collectFiles(path)).sort();
if (!files.length) {
  console.log("No artifact files found.");
  process.exit(0);
}

for (const file of files) {
  const bytes = readFileSync(file);
  const hash = createHash("sha256").update(bytes).digest("hex");
  console.log(`${hash}  ${bytes.length}  ${file}`);
}

function collectFiles(path) {
  const stat = statSync(path);
  if (stat.isFile()) return [path];
  if (!stat.isDirectory()) return [];

  return readdirSync(path)
    .filter((entry) => entry !== ".DS_Store")
    .flatMap((entry) => collectFiles(join(path, entry)));
}
