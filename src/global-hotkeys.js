const STOP_ALL_SHORTCUT = "CommandOrControl+Alt+Escape";

export function isGlobalHotkeyAvailable(globalObject = window) {
  return Boolean(globalObject.__TAURI__?.globalShortcut);
}

export function shortcutForClipKey(key) {
  const normalized = String(key || "").trim().slice(0, 1).toUpperCase();
  return normalized ? `CommandOrControl+Alt+${normalized}` : "";
}

export async function registerGlobalClipHotkeys({ sounds, playSound, stopAllSounds, globalObject = window }) {
  const globalShortcut = globalObject.__TAURI__?.globalShortcut;
  if (!globalShortcut) {
    return {
      registered: 0,
      unavailable: true
    };
  }

  await unregisterGlobalClipHotkeys(globalObject);

  const registrations = new Map();
  for (const sound of sounds) {
    const shortcut = shortcutForClipKey(sound.shortcut);
    if (!shortcut || registrations.has(shortcut)) continue;
    registrations.set(shortcut, () => playSound(sound.id));
  }
  registrations.set(STOP_ALL_SHORTCUT, stopAllSounds);

  let registered = 0;
  for (const [shortcut, handler] of registrations) {
    await globalShortcut.register(shortcut, (event) => {
      if (event?.state && event.state !== "Pressed") return;
      handler();
    });
    registered += 1;
  }

  return { registered, unavailable: false };
}

export async function unregisterGlobalClipHotkeys(globalObject = window) {
  const globalShortcut = globalObject.__TAURI__?.globalShortcut;
  if (!globalShortcut) return;
  await globalShortcut.unregisterAll();
}

export function describeGlobalHotkeys() {
  return "Global hotkeys use Ctrl/Cmd+Alt plus each clip shortcut. Stop All uses Ctrl/Cmd+Alt+Escape.";
}
