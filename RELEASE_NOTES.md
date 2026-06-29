# Release Notes

## v1.0.0-rc.1

Date: 2026-06-28

This is the first personal-production release candidate for the local Discord soundboard.

### MVP Scope

- Local-only sound library with IndexedDB persistence.
- Direct local audio upload.
- Per-clip playback, volume, favorite state, shortcut, tags, trim, normalization/gain, and fades.
- Search, tag filtering, favorites, recent filter, random visible clip, Stop All, grouped tag view, and bulk actions.
- Portable JSON library export/import with embedded audio data.
- Tauri desktop shell for macOS and Windows.
- Desktop global hotkeys for clips and Stop All.
- Best-effort output-device selection, with BlackHole and VB-CABLE routing guidance.
- Recovery states for missing audio blobs, decode failures, failed imports, and unavailable output devices.
- Data-safety prompts for deletes when no recent export is known.

### Install

Use [INSTALL.md](INSTALL.md) for unsigned local desktop install, upgrade, and rollback steps.

Current release candidate builds are unsigned:

- macOS may require manual approval in System Settings before first launch.
- Windows may show SmartScreen warnings for local unsigned builds.

### Discord Routing

Use [DISCORD_ROUTING.md](DISCORD_ROUTING.md) to verify routing.

- macOS target route: BlackHole.
- Windows target route: VB-CABLE.
- App-level output selection is best-effort and depends on WebView support.
- System routing remains the supported fallback for v1.

### Backup And Rollback

Before replacing a daily-use build:

1. Export a fresh JSON library backup.
2. Keep the backup outside the app data directory.
3. Keep the previous known-good desktop artifact.
4. Install or launch the new build.
5. Confirm the existing library appears, or import the JSON backup.
6. Verify at least one edited clip preserves audio data, tags, favorite state, volume, shortcut, trim, gain, normalization, and fades.

If the new build fails, relaunch the previous known-good build and import the JSON backup if needed.

### Known Limitations

- Desktop builds are unsigned and not notarized.
- Public installer polish is not configured.
- DMG packaging may require a macOS host that supports `hdiutil` disk image creation; the default macOS app bundle build is the release-candidate fallback.
- Desktop verification requires Rust, Cargo, and platform-specific Tauri prerequisites.
- Output-device selection depends on WebView support for `setSinkId`.
- Native low-level audio routing is not part of this release candidate.
- Desktop-only machine settings are not included in portable library backups.
- Discord bot playback is out of scope.

### Verification Status

Verified in the local development environment:

- `npm run verify:release`
- Browser smoke at desktop width
- Browser smoke at mobile/narrow width
- No browser console warnings/errors during smoke checks
- No horizontal overflow in smoke checks

Still required before promoting to final v1:

- `npm ci` on each desktop build machine
- `npm run check:desktop-prereqs` with all required items present
- `npm run verify:release:desktop` on a machine with Cargo installed
- `npm run desktop:build` on macOS for the app bundle
- `npm run desktop:build:msi` on Windows
- Optional `npm run desktop:build:dmg` on a compatible macOS host
- macOS Discord routing with BlackHole
- Windows Discord routing with VB-CABLE
- Global hotkeys while Discord is focused on both platforms
- Real-library export/import round-trip in desktop builds
