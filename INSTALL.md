# Unsigned Desktop Install Guide

This project targets personal desktop production first. Builds are local, unsigned, and not intended for app-store distribution yet.

## Prerequisites

- Node.js and npm
- Rust and Cargo
- Tauri v2 platform prerequisites for the target operating system
- A current JSON library backup exported from the app before upgrading

Native Rust/Cargo and platform setup details are tracked in [NATIVE_SETUP.md](NATIVE_SETUP.md).

Install locked JavaScript dependencies:

```bash
npm ci
```

Run the release verifier:

```bash
npm run verify:release
```

Check desktop prerequisites:

```bash
npm run check:desktop-prereqs
```

The prerequisite report must show Node.js, npm, `@tauri-apps/cli`, Rust, and Cargo as present before desktop release verification can pass.

Run the desktop verifier on a machine with the required prerequisites:

```bash
npm run verify:release:desktop
```

Build the unsigned desktop app bundle:

```bash
npm run desktop:build
```

Optional platform installer packaging:

```bash
npm run desktop:build:dmg
npm run desktop:build:msi
```

Record checksums for generated artifacts:

```bash
npm run checksum:artifacts -- src-tauri/target/release/bundle
```

## macOS Local Install

Expected default artifact type: `.app` bundle from the Tauri build output.

Optional artifact type: `.dmg` from `npm run desktop:build:dmg` on a macOS host that supports `hdiutil` disk image creation.

Personal install flow:

1. Export a JSON library backup from the previous working build.
2. Run `npm ci`.
3. Run `npm run check:desktop-prereqs` and fix any missing required item.
4. Run `npm run verify:release:desktop`.
5. Build with `npm run desktop:build`.
6. Record artifact checksums with `npm run checksum:artifacts -- src-tauri/target/release/bundle`.
7. Open the generated app bundle.
8. If macOS blocks the unsigned app, use System Settings privacy/security controls to allow the local app.
9. Launch the app.
10. Import the JSON backup if the existing desktop library is not present.
11. Run the macOS checks in [RELEASE.md](RELEASE.md).

Expected limitations:

- The app is unsigned and not notarized, so macOS may warn before first launch.
- DMG packaging can fail on restricted or headless hosts when `hdiutil` cannot create disk images. Use the default app bundle build for release-candidate QA in that environment.

## Windows Local Install

Expected artifact type: `.msi` from `npm run desktop:build:msi` on Windows.

Personal install flow:

1. Export a JSON library backup from the previous working build.
2. Run `npm ci`.
3. Run `npm run check:desktop-prereqs` and fix any missing required item.
4. Run `npm run verify:release:desktop`.
5. Build with `npm run desktop:build:msi`.
6. Record artifact checksums with `npm run checksum:artifacts -- src-tauri/target/release/bundle`.
7. Run the generated installer.
8. If Windows SmartScreen warns about the unsigned app, allow the local build only if it came from your clean checkout.
9. Launch the app.
10. Import the JSON backup if the existing desktop library is not present.
11. Run the Windows checks in [RELEASE.md](RELEASE.md).

Expected limitation:

- The app is unsigned, so Windows may show SmartScreen warnings.

## Upgrade Safety

Before replacing a daily-use build:

1. Export a fresh JSON library backup.
2. Keep the backup outside the app data directory.
3. Keep the previous working desktop artifact until the new build has passed a real Discord session.
4. Run `npm run verify:release` from the checkout used for the build.
5. Run `npm run verify:release:desktop` on the target desktop machine.
6. Launch the new build and confirm the existing library appears.
7. If the library is missing, import the JSON backup.
8. Confirm at least one clip preserves audio data, tags, favorite state, volume, shortcut, trim points, gain, normalization, and fades.

Do not delete old backups until the new build has been used successfully with real clips.

## Rollback

If the new build cannot read the existing library or cannot play clips reliably:

1. Quit the new app.
2. Relaunch the previous known-good app build.
3. Import the latest JSON backup if needed.
4. Record the failure in [RC_CHECKLIST.md](RC_CHECKLIST.md).

The portable JSON backup is the recovery path for v1. Desktop-only settings such as output devices and hotkey enablement are machine-specific and are not part of library backups.
