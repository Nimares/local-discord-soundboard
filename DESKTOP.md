# Desktop Packaging Notes

The desktop app uses Tauri v2 around the existing static browser app. The v1 desktop spike intentionally keeps clip storage in IndexedDB so browser and desktop libraries remain compatible through JSON backups.

## Prerequisites

- Node.js and npm
- Rust and Cargo
- Platform prerequisites from the Tauri v2 setup guide

Install JavaScript dependencies once:

```bash
npm install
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

## Backup Compatibility

- Browser and desktop builds use the same portable JSON library backup format.
- Browser-created backups should import into desktop without migration.
- Desktop-created backups should import back into browser.
- Machine-specific desktop settings, such as future hotkey or output-device settings, must stay out of library backups.
- The original audio blobs remain unchanged; trims, gain, normalization, and fades are playback metadata.

## Current Limitations

- Bundle signing, notarization, and installer polish are not configured yet.
- Native global hotkeys and output-device routing are intentionally deferred to the next sprint.
- The checked-in SVG icon is a placeholder; production bundles should use generated `.icns` and `.ico` assets.
