# Sound Board

A local soundboard for online chats, primarily Discord.

The current implementation is a dependency-free browser app packaged with Tauri for personal desktop use. It focuses on local clips, portable backups, global desktop hotkeys, and Discord routing through platform audio tools.

## Current Features

- Direct local upload with file picker or drag and drop
- Persistent local storage through IndexedDB
- Per-clip playback, volume, playback-only normalization/gain, fade in/out, favorite state, chip-based tags, shortcut key, and non-destructive trims
- Search, tag filtering, favorites filter, recent filter, random visible clip, and stop all
- View all clips in one grid or group clips by tag, with untagged clips kept visible
- Bulk selection for visible clips, favorites, tags, and deletion
- Persistent light and dark display modes
- Export and import full library backups with embedded audio files
- Waveform preview generated locally in the browser
- No account, server, or cloud storage

## Running

Recommended local run:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4173/` in a modern Chromium-based browser.

Before desktop packaging or release-candidate work, run the browser checklist in [QA.md](QA.md).

Desktop packaging notes, Tauri commands, and browser/desktop backup compatibility are tracked in [DESKTOP.md](DESKTOP.md).
Unsigned desktop install and upgrade guidance is tracked in [INSTALL.md](INSTALL.md).
Native desktop build-machine setup is tracked in [NATIVE_SETUP.md](NATIVE_SETUP.md).
Discord routing verification for macOS and Windows is tracked in [DISCORD_ROUTING.md](DISCORD_ROUTING.md).
Versioned release notes are tracked in [RELEASE_NOTES.md](RELEASE_NOTES.md).

## Library Backups

Use the Library panel to export a JSON backup containing sound metadata and embedded audio data. Importing a backup merges sounds into the current browser library, preserving tags, favorites, volume, trim points, playback polish settings, and shortcuts when possible while avoiding duplicate names and shortcut conflicts.

Playback polish settings are applied only while a clip plays. Normalization, gain, fades, volume, and trims do not rewrite or replace the original stored audio blob.

For Discord use, route the browser or future desktop app output into a virtual microphone device, then select that device as Discord's input:

- macOS: BlackHole
- Windows: VB-CABLE
- Linux: PipeWire/PulseAudio virtual sink

## Roadmap

1. Complete release-candidate QA for the Tauri desktop app on macOS and Windows.
2. Verify global hotkeys, Stop All, and Discord routing in real Discord sessions.
3. Harden unsigned local desktop builds and upgrade safety for personal use.
4. Prepare a versioned personal v1 release with explicit limitations and rollback steps.
5. Optional after v1: signed installers, richer native audio routing, or Discord bot mode.

## Architecture Notes

The prototype uses plain HTML, CSS, and JavaScript so the first user-facing workflow is usable without dependency setup. Sound metadata and blobs are stored in IndexedDB under the `local-sound-board` database.

The native path is now Tauri around the existing dependency-free app. If Discord bot playback becomes the primary goal, a separate service using either TypeScript with `discord.js` or Elixir Phoenix like Soundbored is a better fit.

The main browser architecture has been split into dependency-free ES modules. Future desktop-specific features should stay behind the Tauri bridge and avoid leaking machine-specific settings into portable library backups.

Discord usability remains the product constraint that should drive prioritization. Browser playback is enough to demo the board; daily use depends on the desktop shell, global hotkeys, and a verified platform routing workflow.
