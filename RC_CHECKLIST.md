# v1 Release Candidate QA

Use this document to record each release-candidate pass. The checklist is intentionally explicit because v1 production means personal daily-use stability, not public-store distribution.

## Release Candidate Target

- Candidate: `v1.0.0-rc.1`
- Date started: 2026-06-28
- Branch: `codex/semantic-soundboard`
- Storage backend: IndexedDB `local-sound-board` / `sounds`
- Backup format: portable JSON with embedded audio data
- Desktop shell: Tauri v2

## MVP Gates

The candidate is not ready for daily use until all MVP gates are complete.

| Gate | Required Result | Status |
| --- | --- | --- |
| Static verification | `npm run verify:release` passes | Passed locally on 2026-06-28 |
| Desktop verification | `npm run verify:release:desktop` passes on a machine with Rust/Cargo | Passed locally on 2026-06-29 |
| macOS desktop launch | Unsigned app launches and plays clips | Pending |
| Windows desktop launch | Unsigned app launches and plays clips | Pending |
| Global hotkeys | Clip hotkeys trigger while Discord is focused | Pending |
| Global stop-all | Stop All works while Discord is focused | Pending |
| Routing | Discord receives app audio through BlackHole or VB-CABLE | Pending |
| Backup safety | Browser and desktop backups round-trip both directions | Pending |
| Upgrade safety | Fresh backup exists and previous artifact is retained before replacement | Pending |
| Artifact traceability | macOS and Windows build artifact checksums are recorded | Pending |
| Data safety | Delete/import/export failure paths avoid silent data loss | Covered by local tests; desktop/manual pass pending |
| Known limitations | User-facing limitations are documented | Documented in release notes |

## Automated Verification

Run from a clean checkout:

```bash
npm ci
npm run check:desktop-prereqs
npm run verify:release
```

Run on each desktop release machine after Rust, Cargo, and Tauri platform prerequisites are installed:

```bash
npm run check:desktop-prereqs
npm run verify:release:desktop
npm run desktop:build
```

Record the result:

| Command | Platform | Result | Notes |
| --- | --- | --- | --- |
| `npm run check:desktop-prereqs` | local dev | Passed | Node.js, npm, Tauri CLI, Rust, Cargo, and Xcode command line tools present |
| `npm run verify:release` | local dev | Passed | Desktop prerequisite report is non-blocking for browser/static verification |
| `npm run verify:release:desktop` | macOS | Passed | Local Rust/Tauri check passes |
| `npm run desktop:build` | macOS | Passed | Generated `Sound Board.app` |
| `npm run checksum:artifacts -- src-tauri/target/release/bundle/macos` | macOS | Passed | `sound-board` SHA-256 `3636f56c9abd729bd26fb333431d1adaa050ec45c6ed557c8268bae4fab1920c` |
| `npm run desktop:build:dmg` | macOS | Blocked locally | `hdiutil: create failed - Device not configured`; use `.app` bundle for local QA or build DMG on compatible host |
| `npm run verify:release:desktop` | Windows | Pending |  |
| `npm run desktop:build:msi` | Windows | Pending |  |
| `npm run checksum:artifacts -- src-tauri/target/release/bundle` | Windows | Pending | Record generated `.msi` checksum |

## Real Library Matrix

Test with a realistic personal library instead of a single sample file.

| Clip Type | Required Checks | Status |
| --- | --- | --- |
| Short clip under 3 seconds | Play, hotkey, stop-all, export/import | Pending |
| Long clip over 30 seconds | Play, seekless stop-all, export/import | Pending |
| Quiet clip | Gain/normalize improves playback without rewriting blob | Pending |
| Loud clip | Reduced gain persists after restart | Pending |
| Trimmed clip | Trim start/end persist and playback respects range | Pending |
| Faded clip | Fade in/out persist and playback applies fades | Pending |
| Multi-tag clip | Appears in every tag group and duplicate cards stay synchronized | Pending |
| Shortcut clip | Browser shortcut works when focused; desktop hotkey works globally | Pending |

## Browser Smoke

Start the local server:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Open:

```text
http://127.0.0.1:4173/?v=rc-YYYY-MM-DD
```

Required checks:

- App loads without console errors. Local smoke passed on 2026-06-28.
- Desktop width has no overlapping controls. Local smoke passed on 2026-06-28.
- Mobile width around 390px has no overlapping controls. Local smoke passed on 2026-06-28.
- Import a real audio clip.
- Edit name, favorite, shortcut, tags, trim, volume, normalize, gain, fade in, and fade out.
- Reload and confirm settings persist.
- Switch grouped view and confirm multi-tag duplicate cards are synchronized.
- Use random visible clip.
- Use Stop All.
- Export a backup.
- Import the backup into a clean browser profile or after deleting local data.

## Desktop Smoke

Use [NATIVE_SETUP.md](NATIVE_SETUP.md) for build-machine setup and [INSTALL.md](INSTALL.md) for unsigned install, upgrade, and rollback procedure.

Required checks on macOS and Windows:

- Launch the unsigned desktop app.
- Import a browser-created backup.
- Play existing clips.
- Confirm edited clip metadata persists after app restart.
- Confirm export from desktop imports back into browser.
- Enable global hotkeys.
- Trigger a clip while Discord is focused.
- Trigger global Stop All while Discord is focused.
- Select output device where supported.
- Confirm unavailable output devices show recoverable feedback.

## Discord Routing Smoke

Use [DISCORD_ROUTING.md](DISCORD_ROUTING.md) for the platform-specific routing procedure.

Required checks:

- macOS: route app audio through BlackHole and confirm Discord receives it.
- Windows: route app audio through VB-CABLE and confirm Discord receives it.
- Confirm the user can still monitor the soundboard audio through their normal headphones, using OS or routing-tool monitoring as needed.
- Confirm docs explain any manual system routing requirement.

## Release Blockers

Record blockers as they are found. Fix only MVP blockers during the release-candidate sprint.

| Blocker | Platform | Severity | Resolution |
| --- | --- | --- | --- |
| DMG creation is unavailable in the current local environment | macOS local dev | Medium | `hdiutil` reports `Device not configured`; use generated `.app` for local release-candidate QA or create DMG on a compatible macOS host |

## Sign-Off

The release candidate can become v1 only after:

- All MVP gates are complete or explicitly documented as accepted limitations.
- A current JSON library backup exists outside the app data directory.
- The app has been used successfully in a real Discord session on macOS and Windows.
- Rollback instructions in [RELEASE.md](RELEASE.md) are current.
