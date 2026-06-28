# Desktop Packaging Notes

The desktop app uses Tauri v2 around the existing static browser app. The v1 desktop spike intentionally keeps clip storage in IndexedDB so browser and desktop libraries remain compatible through JSON backups.

## Prerequisites

- Node.js and npm
- Rust and Cargo
- Platform prerequisites from the Tauri v2 setup guide

Install locked JavaScript dependencies once:

```bash
npm ci
```

Run the desktop app in development:

```bash
npm run desktop:dev
```

Build static web assets for desktop packaging:

```bash
npm run build:web
```

Build desktop artifacts:

```bash
npm run desktop:build
```

Before cutting a personal release candidate, run the full release checklist in [RELEASE.md](RELEASE.md) and record the candidate results in [RC_CHECKLIST.md](RC_CHECKLIST.md).

Unsigned local install and upgrade steps are documented in [INSTALL.md](INSTALL.md).
Native desktop build-machine setup is documented in [NATIVE_SETUP.md](NATIVE_SETUP.md).

## Backup Compatibility

- Browser and desktop builds use the same portable JSON library backup format.
- Browser-created backups should import into desktop without migration.
- Desktop-created backups should import back into browser.
- Machine-specific desktop settings, such as future hotkey or output-device settings, must stay out of library backups.
- The original audio blobs remain unchanged; trims, gain, normalization, and fades are playback metadata.

## Global Hotkeys

- Global clip hotkeys are available only in the Tauri desktop app.
- Desktop hotkeys use `Ctrl/Cmd+Alt` plus the clip shortcut key.
- Stop All uses `Ctrl/Cmd+Alt+Escape`.
- The browser still uses the plain one-key shortcuts while the page is focused.

## Output Devices

- Output-device selection is best-effort and depends on WebView/browser support for audio output enumeration and `setSinkId`.
- The selected output device is saved as a desktop setting and is not included in library backups.
- New clips and active playback attempt to use the selected device when supported.
- If output selection is unavailable, use system routing with BlackHole on macOS or VB-CABLE on Windows.
- Release-candidate routing checks are documented in [DISCORD_ROUTING.md](DISCORD_ROUTING.md).

## Current Limitations

- Bundle signing, notarization, and public installer polish are not configured yet.
- Output-device routing currently depends on WebView/browser support; deeper native routing remains a future production-hardening task.
- The checked-in SVG icon is a placeholder; production bundles should use generated `.icns` and `.ico` assets.
