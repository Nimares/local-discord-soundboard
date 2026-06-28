import assert from "node:assert/strict";
import {
  getTrimRange,
  normalizeFade,
  normalizeGain,
  normalizeTags,
  normalizeTrimRange,
  normalizeVolume,
  uniqueName
} from "../src/clip-utils.js";
import {
  loadDesktopSettings,
  normalizeDesktopSettings,
  saveDesktopSettings
} from "../src/desktop-settings.js";
import {
  BACKUP_REMINDER_DAYS,
  buildDeleteConfirmation,
  markLibraryExported,
  needsBackupReminder,
  readLastLibraryExportedAt
} from "../src/data-safety.js";
import {
  applyAudioOutputToContext,
  applyAudioOutputToElement,
  canSelectAudioOutput,
  listAudioOutputDevices
} from "../src/audio-output.js";
import {
  isGlobalHotkeyAvailable,
  shortcutForClipKey
} from "../src/global-hotkeys.js";
import { normalizeSoundRecord } from "../src/sound-record.js";

assert.deepEqual(normalizeTags(["Alert, funny", "ALERT", "  ", "music"]), ["alert", "funny", "music"]);
assert.equal(uniqueName("Clip", new Set(["clip", "clip 2"])), "Clip 3");

assert.deepEqual(normalizeTrimRange(2, 5, 10), { start: 2, end: 5 });
assert.deepEqual(normalizeTrimRange(-10, 1, 10), { start: 0, end: 1 });
assert.deepEqual(normalizeTrimRange(4, 2, 10), { start: 4, end: null });
assert.deepEqual(getTrimRange({ trimStart: 3, trimEnd: 9, duration: 5 }), { start: 3, end: 5 });

assert.equal(normalizeVolume(999), 150);
assert.equal(normalizeVolume(-20), 0);
assert.equal(normalizeGain(999), 300);
assert.equal(normalizeGain("bad"), 100);
assert.equal(normalizeFade(999), 30);
assert.equal(normalizeFade(-1), 0);

const restored = normalizeSoundRecord({
  name: "  Imported Clip  ",
  fileName: "clip.wav",
  type: "audio/wav",
  size: "1024",
  blob: { placeholder: true },
  tags: ["A", "a,b"],
  volume: 999,
  gain: -1,
  fadeIn: 99,
  trimStart: 1,
  trimEnd: 0.5
});

assert.equal(restored.name, "Imported Clip");
assert.equal(restored.size, 1024);
assert.deepEqual(restored.tags, ["a", "b"]);
assert.equal(restored.volume, 150);
assert.equal(restored.gain, 0);
assert.equal(restored.fadeIn, 30);
assert.deepEqual({ start: restored.trimStart, end: restored.trimEnd }, { start: 1, end: null });

assert.deepEqual(normalizeDesktopSettings({
  globalHotkeysEnabled: 1,
  audioOutputDeviceId: 42
}), {
  globalHotkeysEnabled: true,
  audioOutputDeviceId: ""
});

const memoryStorage = new Map();
const storage = {
  getItem: (key) => memoryStorage.get(key) ?? null,
  setItem: (key, value) => memoryStorage.set(key, value)
};
saveDesktopSettings({ globalHotkeysEnabled: true, audioOutputDeviceId: "speaker-1" }, storage);
assert.deepEqual(loadDesktopSettings(storage), {
  globalHotkeysEnabled: true,
  audioOutputDeviceId: "speaker-1"
});

const originalWarn = console.warn;
console.warn = () => {};
try {
  assert.deepEqual(saveDesktopSettings({
    globalHotkeysEnabled: true,
    audioOutputDeviceId: "speaker-2"
  }, {
    setItem: () => {
      throw new Error("storage blocked");
    }
  }), {
    globalHotkeysEnabled: true,
    audioOutputDeviceId: "speaker-2"
  });
  assert.deepEqual(loadDesktopSettings({
    getItem: () => {
      throw new Error("storage blocked");
    }
  }), {
    globalHotkeysEnabled: false,
    audioOutputDeviceId: ""
  });
} finally {
  console.warn = originalWarn;
}

assert.equal(shortcutForClipKey("a"), "CommandOrControl+Alt+A");
assert.equal(shortcutForClipKey(""), "");
assert.equal(isGlobalHotkeyAvailable({}), false);
assert.equal(isGlobalHotkeyAvailable({ __TAURI__: { globalShortcut: {} } }), true);
assert.equal(canSelectAudioOutput({ HTMLMediaElement: { prototype: { setSinkId: () => {} } } }), true);
assert.deepEqual(await listAudioOutputDevices({
  enumerateDevices: async () => [
    { kind: "audioinput", deviceId: "mic", label: "Mic" },
    { kind: "audiooutput", deviceId: "speaker", label: "Speaker" }
  ]
}), {
  devices: [{ deviceId: "speaker", label: "Speaker" }],
  unavailable: false
});

let elementSink = "";
assert.equal(await applyAudioOutputToElement({
  setSinkId: async (deviceId) => {
    elementSink = deviceId;
  }
}, "speaker"), true);
assert.equal(elementSink, "speaker");

let contextSink = "";
assert.equal(await applyAudioOutputToContext({
  setSinkId: async (deviceId) => {
    contextSink = deviceId;
  }
}, "speaker"), true);
assert.equal(contextSink, "speaker");

console.warn = () => {};
try {
  assert.equal(await applyAudioOutputToElement({
    setSinkId: async () => {
      throw new Error("device unavailable");
    }
  }, "missing-speaker"), false);
  assert.equal(await applyAudioOutputToContext({
    setSinkId: async () => {
      throw new Error("device unavailable");
    }
  }, "missing-speaker"), false);
} finally {
  console.warn = originalWarn;
}

const exportStorage = new Map();
const exportStorageAdapter = {
  getItem: (key) => exportStorage.get(key) ?? null,
  setItem: (key, value) => exportStorage.set(key, value)
};
const now = Date.parse("2026-06-28T10:00:00.000Z");
markLibraryExported(exportStorageAdapter, now);
assert.equal(readLastLibraryExportedAt(exportStorageAdapter), now);
assert.equal(needsBackupReminder(now, now + BACKUP_REMINDER_DAYS * 24 * 60 * 60 * 1000 - 1), false);
assert.equal(needsBackupReminder(now, now + BACKUP_REMINDER_DAYS * 24 * 60 * 60 * 1000 + 1), true);
assert.match(buildDeleteConfirmation({ name: "Horn", lastExportedAt: null, now }), /Export Library first/);
assert.doesNotMatch(buildDeleteConfirmation({ count: 2, lastExportedAt: now, now }), /Export Library first/);

console.log("clip utility tests passed");
