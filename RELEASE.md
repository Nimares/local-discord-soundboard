# Personal Release Checklist

Use this checklist before cutting a personal desktop release candidate.

Record each candidate pass in [RC_CHECKLIST.md](RC_CHECKLIST.md). The release checklist defines the process; the release-candidate checklist records platform-specific results and blockers.

Versioned release notes are maintained in [RELEASE_NOTES.md](RELEASE_NOTES.md).

## 1. Clean Checkout Verification

```bash
npm ci
npm run verify:release
```

Confirm the working tree is clean before building desktop artifacts.

## 2. Browser Data Safety

- Run the browser QA checklist in [QA.md](QA.md).
- Export a JSON backup from the browser app.
- Import that backup into a clean browser profile.
- Confirm at least one edited clip preserves audio data, tags, favorite state, volume, shortcut, trim points, gain, normalization, and fades.

## 3. Desktop Build

Install Rust, Cargo, and the platform prerequisites from the Tauri v2 setup guide before building desktop artifacts.

Follow [INSTALL.md](INSTALL.md) for unsigned local install, upgrade, and rollback steps.
Use [NATIVE_SETUP.md](NATIVE_SETUP.md) for macOS and Windows build-machine setup.

Desktop verification:

```bash
npm run check:desktop-prereqs
npm run verify:release:desktop
```

Unsigned local build:

```bash
npm run desktop:build
```

Development launch:

```bash
npm run desktop:dev
```

Expected current limitations:

- Builds are unsigned and not notarized.
- Store packaging is not configured.
- DMG packaging may require a macOS host that supports `hdiutil` disk image creation.
- Native global hotkeys and output-device selection require verification in the Tauri app on each platform.
- Output-device selection still depends on WebView support for audio output APIs.

## 4. macOS Checks

- Follow the macOS routing flow in [DISCORD_ROUTING.md](DISCORD_ROUTING.md).
- Launch the unsigned app locally.
- Import a browser-created library backup.
- Play a clip, Stop All, use Random, and verify volume/trim/gain/fade settings.
- Enable global hotkeys and verify `Cmd+Alt+<clip shortcut>` while Discord is focused.
- Verify `Cmd+Alt+Escape` stops playback.
- Route audio through BlackHole or the chosen virtual device.

## 5. Windows Checks

- Follow the Windows routing flow in [DISCORD_ROUTING.md](DISCORD_ROUTING.md).
- Launch the unsigned app locally.
- Import a browser-created library backup.
- Play a clip, Stop All, use Random, and verify volume/trim/gain/fade settings.
- Enable global hotkeys and verify `Ctrl+Alt+<clip shortcut>` while Discord is focused.
- Verify `Ctrl+Alt+Escape` stops playback.
- Route audio through VB-CABLE or the chosen virtual device.

## 6. Rollback

- Keep the latest known-good JSON library backup outside the app data directory.
- If a desktop build cannot read the existing library, import the JSON backup into the browser app and continue from the browser build.
- Do not delete old backups until a new release has been used successfully with real clips.
- Keep the previous known-good desktop artifact until the new build passes a real Discord session.
