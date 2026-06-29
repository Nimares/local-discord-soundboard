# Native Desktop Setup

Use this guide on the macOS and Windows machines that will produce unsigned desktop builds.

## Goal

`npm run check:desktop-prereqs` must report all required prerequisites as present before running:

```bash
npm run verify:release:desktop
npm run desktop:build
```

## Shared Steps

From a clean checkout:

```bash
npm ci
npm run check:desktop-prereqs
```

If Rust or Cargo are missing, install Rust through rustup, then open a new terminal so the Cargo environment is available on `PATH`.

Expected required checks:

- Node.js
- npm
- `@tauri-apps/cli`
- Rust compiler
- Cargo

## macOS

Required setup:

- Xcode command line tools
- Rust and Cargo through rustup
- Locked JavaScript dependencies through `npm ci`

Verification:

```bash
npm run check:desktop-prereqs
npm run verify:release:desktop
npm run desktop:build
```

After building:

```bash
npm run checksum:artifacts -- src-tauri/target/release/bundle
```

Then complete the macOS checks in [RELEASE.md](RELEASE.md) and routing checks in [DISCORD_ROUTING.md](DISCORD_ROUTING.md).

Optional DMG packaging:

```bash
npm run desktop:build:dmg
```

If `hdiutil` reports `Device not configured`, use the default `.app` bundle for release-candidate QA and create the DMG on a host that supports disk image creation.

## Windows

Required setup:

- Microsoft C++ build tools required by Tauri
- WebView2 runtime if it is not already present
- Rust and Cargo through rustup using the MSVC toolchain
- Locked JavaScript dependencies through `npm ci`

Verification:

```bash
npm run check:desktop-prereqs
npm run verify:release:desktop
npm run desktop:build:msi
```

After building:

```bash
npm run checksum:artifacts -- src-tauri/target/release/bundle
```

Then complete the Windows checks in [RELEASE.md](RELEASE.md) and routing checks in [DISCORD_ROUTING.md](DISCORD_ROUTING.md).

## Current Local Status

As of the current release-candidate work, this local environment has the JavaScript desktop dependency installed and locked. The remaining native blockers are Rust compiler and Cargo availability.

Run this after installing Rust/Cargo:

```bash
npm run check:desktop-prereqs
npm run verify:release:desktop
```
