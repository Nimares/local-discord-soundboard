# Sound Board

A local soundboard prototype for online chats, primarily Discord.

The current implementation is a dependency-free browser app. It focuses on the first required workflow: directly adding your own local sounds and building a reusable clip board.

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

## Library Backups

Use the Library panel to export a JSON backup containing sound metadata and embedded audio data. Importing a backup merges sounds into the current browser library, preserving tags, favorites, volume, trim points, playback polish settings, and shortcuts when possible while avoiding duplicate names and shortcut conflicts.

Playback polish settings are applied only while a clip plays. Normalization, gain, fades, volume, and trims do not rewrite or replace the original stored audio blob.

For Discord use, route the browser or future desktop app output into a virtual microphone device, then select that device as Discord's input:

- macOS: BlackHole
- Windows: VB-CABLE
- Linux: PipeWire/PulseAudio virtual sink

## Roadmap

1. Keep refining the core browser clip editing and playback workflow before desktop packaging.
2. Package as a desktop app with Tauri or Electron once the core workflow feels solid.
3. Add global hotkeys that work while Discord is focused.
4. Add output-device selection and routing controls.
5. Optional: add Discord bot mode for server-side voice-channel playback.

## Architecture Notes

The prototype uses plain HTML, CSS, and JavaScript so the first user-facing workflow is usable without dependency setup. Sound metadata and blobs are stored in IndexedDB under the `local-sound-board` database.

The natural native path from here is Tauri + React + TypeScript with a Rust audio layer for device routing and global shortcut registration. If Discord bot playback becomes the primary goal, a separate service using either TypeScript with `discord.js` or Elixir Phoenix like Soundbored is a better fit.

The main near-term architectural risk is the size of `app.js`. If another two or three feature chunks land, plan a small modular split before major desktop work.

Discord usability remains the product constraint that should drive prioritization. Browser playback is enough to demo the board, but global hotkeys and clean input-device routing require a desktop or native layer.
