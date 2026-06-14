# Sound Board QA Checklist

Use this checklist before starting desktop packaging work and before each personal release candidate.

## Browser Core

Run the app locally:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4173/?v=qa-YYYY-MM-DD` in a Chromium-based browser.

## Required Checks

- Run `node --check app.js`.
- Run `git diff --check`.
- Confirm the app loads with no browser console errors.
- Import at least one real audio file through the file picker.
- Confirm the imported clip persists after page reload.
- Play the clip, change volume during playback, and use Stop All.
- Edit the clip name, favorite state, shortcut, tags, trim start/end, gain, normalize, fade in, and fade out.
- Confirm invalid trim, gain, and fade values show toast feedback and do not save.
- Confirm the edited clip still plays and its settings persist after reload.
- Switch to grouped view and confirm multi-tag clips appear in each tag group.
- Confirm favorite, search, tag, recent, random, and stop-all controls still work.
- Use bulk selection to favorite, unfavorite, tag, and delete visible clips.
- Export a library backup containing at least one edited clip.
- Import that backup into a clean browser profile or after deleting the local clip.
- Confirm the restored clip preserves tags, favorite state, volume, shortcut where available, trim points, gain, normalize, fades, and audio data.
- Check desktop width and mobile width around 390px for overlapping controls or clipped dialog fields.

## Platform Routing Notes

- macOS: verify browser audio can be routed through BlackHole or the chosen virtual device.
- Windows: verify browser audio can be routed through VB-CABLE or the chosen virtual device.
- Browser routing is only a production rehearsal. Global hotkeys and clean input-device routing belong to the desktop sprint.
