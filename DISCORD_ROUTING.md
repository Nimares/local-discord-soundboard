# Discord Routing Verification

The desktop app can play clips locally, but Discord only receives them when the app output is routed into an input device that Discord can select. For v1, treat routing as a platform setup step and verify it before release.

## MVP Routing Goal

- Clips play from the soundboard while Discord is focused.
- Global hotkeys trigger clips while Discord is focused.
- Global Stop All works while Discord is focused.
- Discord receives the soundboard audio through a virtual input route.
- The user can still monitor audio through headphones.

## macOS: BlackHole Workflow

Use BlackHole or an equivalent virtual audio device.

Recommended verification flow:

1. Install BlackHole.
2. Open Audio MIDI Setup.
3. Create a Multi-Output Device if you need to hear the soundboard locally while routing it.
4. Include the normal headphones/output device and BlackHole in the Multi-Output Device.
5. Set the soundboard app output to the Multi-Output Device when WebView output selection supports it, or set the macOS system output to the Multi-Output Device.
6. In Discord, set the input device to BlackHole.
7. Play a clip from the soundboard.
8. Confirm Discord input activity moves.
9. Trigger a clip through `Cmd+Alt+<clip shortcut>` while Discord is focused.
10. Trigger Stop All through `Cmd+Alt+Escape` while Discord is focused.

Acceptance:

- Discord receives the clip audio.
- The local listener can hear the clip through headphones.
- Global clip hotkeys work while Discord is focused.
- Global Stop All stops active playback.
- If output-device selection is unavailable in the app, the user can still complete the flow through macOS system routing.

## Windows: VB-CABLE Workflow

Use VB-CABLE or an equivalent virtual audio cable.

Recommended verification flow:

1. Install VB-CABLE.
2. Open Windows sound settings.
3. Route the soundboard app output to `CABLE Input` when app-level output selection is available, or set the Windows output route for the app in volume mixer settings.
4. In Discord, set the input device to `CABLE Output`.
5. Enable listening or monitoring through the preferred headphones if local monitoring is needed.
6. Play a clip from the soundboard.
7. Confirm Discord input activity moves.
8. Trigger a clip through `Ctrl+Alt+<clip shortcut>` while Discord is focused.
9. Trigger Stop All through `Ctrl+Alt+Escape` while Discord is focused.

Acceptance:

- Discord receives the clip audio.
- The local listener can monitor the clip through headphones when configured.
- Global clip hotkeys work while Discord is focused.
- Global Stop All stops active playback.
- If output-device selection is unavailable in the app, the user can still complete the flow through Windows sound settings.

## Failure Cases To Record

Record failures in [RC_CHECKLIST.md](RC_CHECKLIST.md).

- Discord input meter does not move.
- The soundboard plays locally but not through Discord.
- The selected output device disappears after restart.
- The app shows an output device as selected but playback still uses the system default.
- Hotkeys work in the app but not while Discord is focused.
- Stop All works in the app but not globally.
- The user cannot monitor routed audio.

## Accepted v1 Limitations

- Routing depends on platform virtual audio devices and operating-system settings.
- App-level output selection depends on WebView support for audio output APIs.
- Machine-specific routing settings are desktop settings and must not be included in portable library backups.
- Native low-level audio routing is out of scope for personal desktop v1 unless release-candidate QA proves the current routing flow unusable.
