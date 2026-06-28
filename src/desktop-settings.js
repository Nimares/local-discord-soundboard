export const DESKTOP_SETTINGS_STORAGE_KEY = "sound-board-desktop-settings";

export const DEFAULT_DESKTOP_SETTINGS = {
  globalHotkeysEnabled: false,
  audioOutputDeviceId: ""
};

export function loadDesktopSettings(storage = window.localStorage) {
  try {
    const parsed = JSON.parse(storage.getItem(DESKTOP_SETTINGS_STORAGE_KEY) || "{}");
    return normalizeDesktopSettings(parsed);
  } catch (error) {
    console.warn("Could not read desktop settings", error);
    return { ...DEFAULT_DESKTOP_SETTINGS };
  }
}

export function saveDesktopSettings(settings, storage = window.localStorage) {
  const normalized = normalizeDesktopSettings(settings);
  try {
    storage.setItem(DESKTOP_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
  } catch (error) {
    console.warn("Could not save desktop settings", error);
  }
  return normalized;
}

export function normalizeDesktopSettings(settings) {
  return {
    globalHotkeysEnabled: Boolean(settings?.globalHotkeysEnabled),
    audioOutputDeviceId: typeof settings?.audioOutputDeviceId === "string" ? settings.audioOutputDeviceId : ""
  };
}
