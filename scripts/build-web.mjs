import { cp, mkdir, rm } from "node:fs/promises";

const outputDir = new URL("../dist/", import.meta.url);
const projectRoot = new URL("../", import.meta.url);

await rm(outputDir, { force: true, recursive: true });
await mkdir(outputDir, { recursive: true });

for (const path of ["index.html", "styles.css", "app.js", "src"]) {
  await cp(new URL(path, projectRoot), new URL(path, outputDir), {
    errorOnExist: false,
    force: true,
    recursive: true
  });
}

console.log("Built static web assets in dist/");
