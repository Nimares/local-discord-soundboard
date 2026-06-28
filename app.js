"use strict";

import {
  APP_VERSION,
  BACKUP_FORMAT_VERSION,
  DEFAULT_AUDIO_POLISH,
  DEFAULT_VOLUME_PERCENT,
  MAX_FADE_SECONDS,
  MAX_GAIN_PERCENT,
  MAX_NORMALIZATION_MULTIPLIER,
  NORMALIZATION_TARGET,
  SHORTCUT_KEYS,
  THEME_STORAGE_KEY
} from "./src/config.js";
import {
  analyzeAudio,
  measurePeakAmplitude,
  readDuration
} from "./src/audio-analysis.js";
import {
  cleanFileName,
  getTrimRange,
  guessMimeType,
  isAudioFile,
  normalizeFade,
  normalizeGain,
  normalizePeakAmplitude,
  normalizeTags,
  normalizeTrimRange,
  normalizeVolume,
  uniqueName
} from "./src/clip-utils.js";
import {
  getAllSounds,
  putSound,
  removeSound
} from "./src/storage.js";
import { normalizeSoundRecord } from "./src/sound-record.js";
import {
  loadDesktopSettings,
  saveDesktopSettings
} from "./src/desktop-settings.js";
import {
  describeGlobalHotkeys,
  isGlobalHotkeyAvailable,
  registerGlobalClipHotkeys,
  unregisterGlobalClipHotkeys
} from "./src/global-hotkeys.js";
import {
  applyAudioOutputToContext,
  applyAudioOutputToElement,
  canSelectAudioOutput,
  listAudioOutputDevices
} from "./src/audio-output.js";
import {
  buildDeleteConfirmation,
  markLibraryExported,
  readLastLibraryExportedAt
} from "./src/data-safety.js";

const state = {
  sounds: [],
  query: "",
  filter: "all",
  boardView: "all",
  activeTag: "",
  playing: new Map(),
  selectedIds: new Set(),
  editingId: null,
  editingTags: [],
  importBatchIds: [],
  importTags: [],
  bulkTags: [],
  desktopSettings: loadDesktopSettings(),
  globalHotkeysRegistered: 0,
  outputDevices: [],
  outputDeviceAvailable: false,
  toastTimer: null
};

const els = {
  fileInput: document.querySelector("#file-input"),
  dropZone: document.querySelector("#drop-zone"),
  exportLibrary: document.querySelector("#export-library"),
  importLibrary: document.querySelector("#import-library"),
  libraryInput: document.querySelector("#library-input"),
  themeToggle: document.querySelector("#theme-toggle"),
  themeLabel: document.querySelector("#theme-label"),
  appVersion: document.querySelector("#app-version"),
  soundGrid: document.querySelector("#sound-grid"),
  emptyState: document.querySelector("#empty-state"),
  searchInput: document.querySelector("#search-input"),
  boardViewSelect: document.querySelector("#board-view-select"),
  filterSelect: document.querySelector("#filter-select"),
  tagStrip: document.querySelector("#tag-strip"),
  bulkBar: document.querySelector("#bulk-bar"),
  selectionCount: document.querySelector("#selection-count"),
  selectVisible: document.querySelector("#select-visible"),
  clearSelection: document.querySelector("#clear-selection"),
  favoriteSelected: document.querySelector("#favorite-selected"),
  unfavoriteSelected: document.querySelector("#unfavorite-selected"),
  tagSelected: document.querySelector("#tag-selected"),
  deleteSelected: document.querySelector("#delete-selected"),
  stopAll: document.querySelector("#stop-all"),
  playRandom: document.querySelector("#play-random"),
  globalHotkeysToggle: document.querySelector("#global-hotkeys-toggle"),
  globalHotkeysStatus: document.querySelector("#global-hotkeys-status"),
  outputDeviceSelect: document.querySelector("#output-device-select"),
  refreshOutputDevices: document.querySelector("#refresh-output-devices"),
  outputDeviceStatus: document.querySelector("#output-device-status"),
  soundCount: document.querySelector("#sound-count"),
  loadedStat: document.querySelector("#loaded-stat"),
  playingStat: document.querySelector("#playing-stat"),
  storageStat: document.querySelector("#storage-stat"),
  template: document.querySelector("#sound-card-template"),
  dialog: document.querySelector("#edit-dialog"),
  editForm: document.querySelector("#edit-form"),
  editName: document.querySelector("#edit-name"),
  editTagList: document.querySelector("#edit-tag-list"),
  editTagInput: document.querySelector("#edit-tag-input"),
  editShortcut: document.querySelector("#edit-shortcut"),
  editTrimStart: document.querySelector("#edit-trim-start"),
  editTrimEnd: document.querySelector("#edit-trim-end"),
  editNormalize: document.querySelector("#edit-normalize"),
  editGain: document.querySelector("#edit-gain"),
  editFadeIn: document.querySelector("#edit-fade-in"),
  editFadeOut: document.querySelector("#edit-fade-out"),
  editFavorite: document.querySelector("#edit-favorite"),
  importDialog: document.querySelector("#organize-import-dialog"),
  importForm: document.querySelector("#organize-import-form"),
  importCount: document.querySelector("#organize-import-count"),
  importTagList: document.querySelector("#import-tag-list"),
  importTagInput: document.querySelector("#import-tag-input"),
  bulkTagDialog: document.querySelector("#bulk-tag-dialog"),
  bulkTagForm: document.querySelector("#bulk-tag-form"),
  bulkTagCount: document.querySelector("#bulk-tag-count"),
  bulkTagList: document.querySelector("#bulk-tag-list"),
  bulkTagInput: document.querySelector("#bulk-tag-input"),
  tagSuggestions: document.querySelector("#tag-suggestions"),
  toast: document.querySelector("#toast")
};

let playbackAudioContext = null;

init().catch((error) => {
  console.error(error);
  showToast("Could not start the sound board.");
});

async function init() {
  els.appVersion.textContent = `v${APP_VERSION}`;
  state.sounds = (await getAllSounds()).map(normalizeSoundRecord);
  bindEvents();
  const recovery = await hydrateDurations();
  await refreshOutputDevices({ silent: true });
  await syncGlobalHotkeys();
  render();
  if (recovery.missingAudio > 0) {
    showToast(`${recovery.missingAudio} clip${recovery.missingAudio === 1 ? "" : "s"} need audio reimport.`);
  } else if (recovery.decodeFailures > 0) {
    showToast(`${recovery.decodeFailures} clip${recovery.decodeFailures === 1 ? "" : "s"} could not be analyzed.`);
  }
}

function bindEvents() {
  syncThemeToggle();
  syncDesktopSettingsControls();
  els.themeToggle.addEventListener("change", () => {
    setTheme(els.themeToggle.checked ? "light" : "dark");
  });
  els.globalHotkeysToggle.addEventListener("change", async () => {
    await updateDesktopSettings({ globalHotkeysEnabled: els.globalHotkeysToggle.checked });
  });
  els.outputDeviceSelect.addEventListener("change", async () => {
    await updateDesktopSettings({ audioOutputDeviceId: els.outputDeviceSelect.value });
    const applied = await applySelectedOutputDeviceToActivePlayback();
    if (!applied) {
      showToast("Could not move active playback to that output.");
    }
  });
  els.refreshOutputDevices.addEventListener("click", async () => {
    await refreshOutputDevices();
  });

  els.fileInput.addEventListener("change", async (event) => {
    await importFiles(Array.from(event.target.files || []));
    event.target.value = "";
  });

  els.exportLibrary.addEventListener("click", exportLibrary);
  els.importLibrary.addEventListener("click", () => els.libraryInput.click());
  els.libraryInput.addEventListener("change", async (event) => {
    await importLibraryBackup(event.target.files?.[0]);
    event.target.value = "";
  });

  ["dragenter", "dragover"].forEach((type) => {
    els.dropZone.addEventListener(type, (event) => {
      event.preventDefault();
      els.dropZone.classList.add("is-dragging");
    });
  });

  ["dragleave", "drop"].forEach((type) => {
    els.dropZone.addEventListener(type, (event) => {
      event.preventDefault();
      els.dropZone.classList.remove("is-dragging");
    });
  });

  els.dropZone.addEventListener("drop", async (event) => {
    await importFiles(Array.from(event.dataTransfer.files || []));
  });

  els.searchInput.addEventListener("input", (event) => {
    state.query = event.target.value.trim().toLowerCase();
    render();
  });

  els.boardViewSelect.addEventListener("change", (event) => {
    state.boardView = event.target.value;
    render();
  });

  els.filterSelect.addEventListener("change", (event) => {
    state.filter = event.target.value;
    render();
  });

  els.selectVisible.addEventListener("click", selectVisibleSounds);
  els.clearSelection.addEventListener("click", clearSelectedSounds);
  els.favoriteSelected.addEventListener("click", () => setSelectedFavorite(true));
  els.unfavoriteSelected.addEventListener("click", () => setSelectedFavorite(false));
  els.tagSelected.addEventListener("click", openBulkTagDialog);
  els.deleteSelected.addEventListener("click", deleteSelectedSounds);
  els.stopAll.addEventListener("click", stopAllSounds);
  els.playRandom.addEventListener("click", playRandomVisibleSound);

  els.editForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (event.submitter?.value === "cancel") {
      els.dialog.close();
      return;
    }
    await saveEdit();
  });

  bindTagEditor({
    input: els.editTagInput,
    getTags: () => state.editingTags,
    setTags: (tags) => {
      state.editingTags = tags;
      renderChipEditor(els.editTagList, state.editingTags);
    }
  });

  els.importForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (event.submitter?.value === "cancel") {
      closeImportOrganizer();
      return;
    }
    await applyImportTags();
  });

  bindTagEditor({
    input: els.importTagInput,
    getTags: () => state.importTags,
    setTags: (tags) => {
      state.importTags = tags;
      renderChipEditor(els.importTagList, state.importTags);
    }
  });

  els.bulkTagForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (event.submitter?.value === "cancel") {
      closeBulkTagDialog();
      return;
    }
    await applyBulkTags();
  });

  bindTagEditor({
    input: els.bulkTagInput,
    getTags: () => state.bulkTags,
    setTags: (tags) => {
      state.bulkTags = tags;
      renderChipEditor(els.bulkTagList, state.bulkTags);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    if (event.key === "Escape") {
      stopAllSounds();
      return;
    }
    const sound = state.sounds.find((item) => item.shortcut?.toLowerCase() === event.key.toLowerCase());
    if (sound) {
      event.preventDefault();
      playSound(sound.id);
    }
  });
}

function syncDesktopSettingsControls() {
  els.globalHotkeysToggle.checked = state.desktopSettings.globalHotkeysEnabled;
  renderOutputDeviceOptions();
  els.outputDeviceSelect.value = state.desktopSettings.audioOutputDeviceId;
  if (!isGlobalHotkeyAvailable()) {
    els.globalHotkeysStatus.textContent = "Desktop-only. Use the packaged app to trigger clips while Discord is focused.";
  } else if (state.desktopSettings.globalHotkeysEnabled) {
    els.globalHotkeysStatus.textContent = state.globalHotkeysRegistered
      ? `${state.globalHotkeysRegistered} desktop hotkey${state.globalHotkeysRegistered === 1 ? "" : "s"} active. ${describeGlobalHotkeys()}`
      : "No clip shortcuts are ready for desktop hotkeys.";
  } else {
    els.globalHotkeysStatus.textContent = `Disabled. ${describeGlobalHotkeys()}`;
  }
  if (!state.outputDeviceAvailable) {
    els.outputDeviceStatus.textContent = "Device selection is unavailable here. Use BlackHole, VB-CABLE, or system routing.";
  } else if (state.desktopSettings.audioOutputDeviceId) {
    els.outputDeviceStatus.textContent = "Selected output is used for new clips and active playback when supported.";
  } else {
    els.outputDeviceStatus.textContent = "Using the system default output device.";
  }
}

async function updateDesktopSettings(nextSettings) {
  state.desktopSettings = saveDesktopSettings({
    ...state.desktopSettings,
    ...nextSettings
  });
  await syncGlobalHotkeys();
  syncDesktopSettingsControls();
}

async function refreshOutputDevices({ silent = false } = {}) {
  try {
    const result = await listAudioOutputDevices();
    state.outputDevices = result.devices;
    state.outputDeviceAvailable = !result.unavailable && canSelectAudioOutput();
    if (state.desktopSettings.audioOutputDeviceId && !state.outputDevices.some((device) => device.deviceId === state.desktopSettings.audioOutputDeviceId)) {
      state.desktopSettings = saveDesktopSettings({
        ...state.desktopSettings,
        audioOutputDeviceId: ""
      });
    }
    syncDesktopSettingsControls();
    if (!silent) {
      showToast(state.outputDeviceAvailable ? "Output devices refreshed." : "Output device selection is unavailable here.");
    }
  } catch (error) {
    console.warn("Could not refresh output devices", error);
    state.outputDevices = [];
    state.outputDeviceAvailable = false;
    syncDesktopSettingsControls();
    if (!silent) showToast("Could not read output devices.");
  }
}

function renderOutputDeviceOptions() {
  const selected = state.desktopSettings.audioOutputDeviceId;
  const options = [new Option("System default", "")];
  for (const device of state.outputDevices) {
    options.push(new Option(device.label, device.deviceId));
  }
  if (selected && !state.outputDevices.some((device) => device.deviceId === selected)) {
    options.push(new Option("Unavailable device", selected));
  }
  els.outputDeviceSelect.replaceChildren(...options);
}

async function applySelectedOutputDeviceToActivePlayback() {
  const entries = Array.from(state.playing.values()).flat();
  if (!entries.length) return true;
  const results = await Promise.all(entries.map(applyOutputDeviceToEntry));
  return results.every(Boolean);
}

async function applyOutputDeviceToEntry(entry) {
  const deviceId = state.desktopSettings.audioOutputDeviceId;
  if (!deviceId) return true;
  const results = await Promise.all([
    applyAudioOutputToElement(entry.audio, deviceId),
    applyAudioOutputToContext(entry.context, deviceId)
  ]);
  return results.some(Boolean);
}

async function syncGlobalHotkeys() {
  if (!state.desktopSettings.globalHotkeysEnabled) {
    await unregisterGlobalClipHotkeys().catch((error) => console.warn("Could not clear global hotkeys", error));
    state.globalHotkeysRegistered = 0;
    return;
  }

  const result = await registerGlobalClipHotkeys({
    sounds: state.sounds,
    playSound,
    stopAllSounds
  }).catch((error) => {
    console.warn("Could not register global hotkeys", error);
    showToast("Could not register desktop hotkeys.");
    return { registered: 0, unavailable: false };
  });

  state.globalHotkeysRegistered = result.registered;
  if (result.unavailable) {
    state.globalHotkeysRegistered = 0;
  }
}

function syncThemeToggle() {
  const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  els.themeToggle.checked = theme === "light";
  els.themeLabel.textContent = theme === "light" ? "Light" : "Dark";
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  syncThemeToggle();
}

async function exportLibrary() {
  if (!state.sounds.length) {
    showToast("No sounds to export.");
    return;
  }

  els.exportLibrary.disabled = true;
  try {
    const sounds = [];
    let skipped = 0;
    for (const sound of state.sounds) {
      const serialized = await serializeSoundForBackup(sound).catch((error) => {
        console.warn("Skipped damaged sound during export", error);
        skipped += 1;
        return null;
      });
      if (serialized) sounds.push(serialized);
    }
    if (!sounds.length) {
      showToast("No exportable audio found. Reimport missing clips first.");
      return;
    }
    const backup = {
      app: "sound-board",
      version: BACKUP_FORMAT_VERSION,
      exportedAt: new Date().toISOString(),
      sounds
    };
    downloadBackup(backup);
    markLibraryExported();
    showToast(skipped
      ? `Exported ${sounds.length} sound${sounds.length === 1 ? "" : "s"}, skipped ${skipped} damaged clip${skipped === 1 ? "" : "s"}.`
      : `Exported ${sounds.length} sound${sounds.length === 1 ? "" : "s"}.`);
  } catch (error) {
    console.error(error);
    showToast("Could not export library.");
  } finally {
    els.exportLibrary.disabled = false;
  }
}

async function serializeSoundForBackup(sound) {
  if (!hasAudioBlob(sound)) {
    throw new Error("Missing audio blob");
  }
  return {
    id: sound.id,
    name: sound.name,
    fileName: sound.fileName,
    type: sound.type,
    size: sound.size,
    tags: sound.tags,
    favorite: sound.favorite,
    volume: normalizeVolume(sound.volume),
    shortcut: sound.shortcut,
    createdAt: sound.createdAt,
    duration: sound.duration,
    trimStart: sound.trimStart ?? 0,
    trimEnd: sound.trimEnd ?? null,
    normalize: Boolean(sound.normalize),
    gain: normalizeGain(sound.gain),
    fadeIn: normalizeFade(sound.fadeIn),
    fadeOut: normalizeFade(sound.fadeOut),
    peakAmplitude: normalizePeakAmplitude(sound.peakAmplitude),
    waveform: sound.waveform,
    audioData: await blobToDataUrl(sound.blob)
  };
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(blob);
  });
}

function downloadBackup(backup) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `sound-board-library-${date}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function importLibraryBackup(file) {
  if (!file) return;

  els.importLibrary.disabled = true;
  try {
    const backup = JSON.parse(await file.text());
    const entries = getBackupEntries(backup);
    const existingIds = new Set(state.sounds.map((sound) => sound.id));
    const existingNames = new Set(state.sounds.map((sound) => sound.name.toLowerCase()));
    const usedShortcuts = new Set(state.sounds.map((sound) => sound.shortcut).filter(Boolean));
    const restored = [];
    let skipped = 0;

    for (const entry of entries) {
      const sound = await restoreSoundFromBackup(entry, { existingIds, existingNames, usedShortcuts }).catch((error) => {
        console.warn("Skipped backup sound", error);
        skipped += 1;
        return null;
      });
      if (!sound) continue;
      await putSound(sound);
      restored.push(sound);
    }

    if (!restored.length) {
      showToast(skipped ? `No valid sounds found. Skipped ${skipped} invalid backup clip${skipped === 1 ? "" : "s"}.` : "No valid sounds found in backup.");
      return;
    }

    state.sounds = [...restored, ...state.sounds].sort((a, b) => b.createdAt - a.createdAt);
    await syncGlobalHotkeys();
    render();
    showToast(importSummary(restored.length, skipped));
  } catch (error) {
    console.error(error);
    showToast("Could not import library backup.");
  } finally {
    els.importLibrary.disabled = false;
  }
}

function getBackupEntries(backup) {
  if (!backup || typeof backup !== "object" || !Array.isArray(backup.sounds)) {
    throw new Error("Invalid backup format");
  }
  return backup.sounds;
}

async function restoreSoundFromBackup(entry, { existingIds, existingNames, usedShortcuts }) {
  if (!entry || typeof entry !== "object") {
    throw new Error("Invalid sound entry");
  }

  const blob = await dataUrlToBlob(entry.audioData);
  const rawFileName = typeof entry.fileName === "string" && entry.fileName.trim() ? entry.fileName.trim() : "Imported sound";
  const baseName = typeof entry.name === "string" && entry.name.trim() ? entry.name.trim() : cleanFileName(rawFileName);
  const name = uniqueName(baseName, existingNames);
  const id = uniqueBackupId(entry.id, existingIds);
  const type = typeof entry.type === "string" && entry.type ? entry.type : blob.type || guessMimeType(rawFileName);
  const sound = normalizeSoundRecord({
    id,
    name,
    fileName: rawFileName,
    type,
    size: blob.size || entry.size,
    blob,
    tags: entry.tags,
    favorite: entry.favorite,
    volume: entry.volume,
    shortcut: restoreShortcut(entry.shortcut, usedShortcuts),
    createdAt: entry.createdAt,
    duration: entry.duration,
    trimStart: entry.trimStart,
    trimEnd: entry.trimEnd,
    normalize: entry.normalize,
    gain: entry.gain,
    fadeIn: entry.fadeIn,
    fadeOut: entry.fadeOut,
    peakAmplitude: entry.peakAmplitude,
    waveform: entry.waveform
  });
  if (sound.normalize && !sound.peakAmplitude) {
    sound.peakAmplitude = await measurePeakAmplitude(blob).catch(() => DEFAULT_AUDIO_POLISH.peakAmplitude);
  }

  existingNames.add(name.toLowerCase());
  return sound;
}

function uniqueBackupId(id, existingIds) {
  const candidate = typeof id === "string" && id.trim() ? id.trim() : "";
  const nextId = candidate && !existingIds.has(candidate) ? candidate : crypto.randomUUID();
  existingIds.add(nextId);
  return nextId;
}

async function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) {
    throw new Error("Missing audio data");
  }
  const response = await fetch(dataUrl);
  if (!response.ok) throw new Error("Could not read audio data");
  return response.blob();
}

function restoreShortcut(shortcut, usedShortcuts) {
  const candidate = typeof shortcut === "string" ? shortcut.trim().slice(0, 1).toLowerCase() : "";
  if (candidate && !usedShortcuts.has(candidate)) {
    usedShortcuts.add(candidate);
    return candidate;
  }
  for (const key of SHORTCUT_KEYS) {
    if (!usedShortcuts.has(key)) {
      usedShortcuts.add(key);
      return key;
    }
  }
  return "";
}

function readTrimInputs(sound) {
  const startValue = els.editTrimStart.value.trim();
  const endValue = els.editTrimEnd.value.trim();
  const start = startValue ? Number(startValue) : 0;
  const end = endValue ? Number(endValue) : null;
  if (!Number.isFinite(start) || start < 0 || (end !== null && (!Number.isFinite(end) || end < 0))) {
    return { error: "Trim times must be positive numbers." };
  }
  const trim = normalizeTrimRange(start, end, sound.duration);
  if (end !== null && trim.end === null) {
    return { error: "Trim end must be after trim start." };
  }
  return trim;
}

function readAudioPolishInputs(trim, sound) {
  const gainValue = els.editGain.value.trim();
  const fadeInValue = els.editFadeIn.value.trim();
  const fadeOutValue = els.editFadeOut.value.trim();
  const gain = gainValue ? Number(gainValue) : DEFAULT_AUDIO_POLISH.gain;
  const fadeIn = fadeInValue ? Number(fadeInValue) : DEFAULT_AUDIO_POLISH.fadeIn;
  const fadeOut = fadeOutValue ? Number(fadeOutValue) : DEFAULT_AUDIO_POLISH.fadeOut;

  if (!Number.isFinite(gain) || gain < 0 || gain > MAX_GAIN_PERCENT) {
    return { error: `Gain must be between 0 and ${MAX_GAIN_PERCENT}%.` };
  }
  if (!Number.isFinite(fadeIn) || !Number.isFinite(fadeOut) || fadeIn < 0 || fadeOut < 0) {
    return { error: "Fade times must be positive numbers." };
  }
  if (fadeIn > MAX_FADE_SECONDS || fadeOut > MAX_FADE_SECONDS) {
    return { error: `Fades can be at most ${MAX_FADE_SECONDS} seconds.` };
  }

  const end = trim.end ?? sound.duration;
  const playableDuration = end ? Math.max(0, end - trim.start) : null;
  if (playableDuration !== null && fadeIn + fadeOut > playableDuration) {
    return { error: "Fades must fit inside the trimmed clip." };
  }

  return {
    normalize: els.editNormalize.checked,
    gain,
    fadeIn,
    fadeOut
  };
}

function importSummary(importedCount, skippedCount) {
  const imported = `Imported ${importedCount} sound${importedCount === 1 ? "" : "s"}`;
  return skippedCount ? `${imported}, skipped ${skippedCount}.` : `${imported}.`;
}

function hasAudioBlob(sound) {
  return sound.blob instanceof Blob && sound.blob.size > 0;
}

async function importFiles(files) {
  const audioFiles = files.filter(isAudioFile);
  if (!audioFiles.length) {
    showToast("No supported audio files found.");
    return;
  }

  const existingNames = new Set(state.sounds.map((sound) => sound.name.toLowerCase()));
  const created = [];
  let analysisFailures = 0;
  for (const file of audioFiles) {
    const sound = normalizeSoundRecord({
      id: crypto.randomUUID(),
      name: uniqueName(cleanFileName(file.name), existingNames),
      fileName: file.name,
      type: file.type || guessMimeType(file.name),
      size: file.size,
      blob: file,
      tags: [],
      favorite: false,
      volume: DEFAULT_VOLUME_PERCENT,
      shortcut: nextAvailableShortcut(),
      createdAt: Date.now(),
      duration: null,
      trimStart: 0,
      trimEnd: null,
      normalize: DEFAULT_AUDIO_POLISH.normalize,
      gain: DEFAULT_AUDIO_POLISH.gain,
      fadeIn: DEFAULT_AUDIO_POLISH.fadeIn,
      fadeOut: DEFAULT_AUDIO_POLISH.fadeOut,
      peakAmplitude: DEFAULT_AUDIO_POLISH.peakAmplitude,
      waveform: []
    });
    sound.duration = await readDuration(file).catch(() => {
      analysisFailures += 1;
      return null;
    });
    const analysis = await analyzeAudio(file).catch(() => null);
    if (analysis) {
      sound.waveform = analysis.waveform;
      sound.peakAmplitude = analysis.peakAmplitude;
    } else {
      analysisFailures += 1;
    }
    await putSound(sound);
    state.sounds.unshift(sound);
    existingNames.add(sound.name.toLowerCase());
    created.push(sound);
  }

  showToast(analysisFailures
    ? `Imported ${created.length} sound${created.length === 1 ? "" : "s"}; ${analysisFailures} analysis step${analysisFailures === 1 ? "" : "s"} failed.`
    : `Imported ${created.length} sound${created.length === 1 ? "" : "s"}.`);
  await syncGlobalHotkeys();
  render();
  openImportOrganizer(created);
}

function nextAvailableShortcut() {
  const used = new Set(state.sounds.map((sound) => sound.shortcut).filter(Boolean));
  for (const key of SHORTCUT_KEYS) {
    if (!used.has(key)) return key;
  }
  return "";
}

function getVisibleSounds() {
  const query = state.query;
  return state.sounds
    .filter((sound) => {
      if (state.filter === "favorites" && !sound.favorite) return false;
      if (state.filter === "recent" && Date.now() - sound.createdAt > 1000 * 60 * 60 * 24 * 14) return false;
      if (state.activeTag && !sound.tags.includes(state.activeTag)) return false;
      if (!query) return true;
      return sound.name.toLowerCase().includes(query) || sound.tags.some((tag) => tag.toLowerCase().includes(query));
    })
    .sort((a, b) => {
      if (state.filter === "recent") return b.createdAt - a.createdAt;
      if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
}

function render() {
  const visibleSounds = getVisibleSounds();
  pruneSelection();
  els.soundGrid.classList.toggle("is-grouped", state.boardView === "groups");
  if (state.boardView === "groups") {
    els.soundGrid.replaceChildren(...renderGroupedSounds(visibleSounds));
  } else {
    els.soundGrid.replaceChildren(...visibleSounds.map(renderSoundCard));
  }
  els.emptyState.classList.toggle("is-hidden", state.sounds.length > 0);
  els.soundGrid.hidden = state.sounds.length === 0;
  renderTags();
  renderTagSuggestions();
  syncDesktopSettingsControls();
  updateStats();
  updateBulkActions(visibleSounds);
}

function renderSoundCard(sound) {
  const fragment = els.template.content.cloneNode(true);
  const card = fragment.querySelector(".sound-card");
  const selectCheckbox = fragment.querySelector(".select-checkbox");
  const playButton = fragment.querySelector(".play-btn");
  const favoriteButton = fragment.querySelector(".favorite-btn");
  const shortcut = fragment.querySelector(".shortcut-pill");
  const name = fragment.querySelector(".clip-name");
  const canvas = fragment.querySelector(".waveform");
  const duration = fragment.querySelector(".duration");
  const fileSize = fragment.querySelector(".file-size");
  const tagRow = fragment.querySelector(".tag-row");
  const volume = fragment.querySelector(".volume-slider");
  const edit = fragment.querySelector(".edit-btn");
  const del = fragment.querySelector(".delete-btn");
  const unavailable = !hasAudioBlob(sound);

  card.dataset.id = sound.id;
  card.classList.toggle("is-playing", state.playing.has(sound.id));
  card.classList.toggle("is-selected", state.selectedIds.has(sound.id));
  card.classList.toggle("is-unavailable", unavailable);
  selectCheckbox.checked = state.selectedIds.has(sound.id);
  favoriteButton.classList.toggle("is-favorite", sound.favorite);
  favoriteButton.textContent = sound.favorite ? "★" : "☆";
  shortcut.textContent = sound.shortcut ? sound.shortcut.toUpperCase() : "-";
  name.textContent = sound.name;
  duration.textContent = unavailable ? "Missing audio" : formatClipDuration(sound);
  fileSize.textContent = formatBytes(sound.size);
  volume.value = String(sound.volume ?? 100);
  playButton.disabled = unavailable;
  playButton.title = unavailable ? "Reimport this clip from a backup or local audio file." : "";

  tagRow.replaceChildren(...sound.tags.map((tag) => {
    const chip = document.createElement("span");
    chip.className = "tag-chip";
    chip.textContent = tag;
    return chip;
  }));

  drawWaveform(canvas, sound.waveform);

  selectCheckbox.addEventListener("change", () => toggleSelection(sound.id, selectCheckbox.checked));
  playButton.addEventListener("click", () => playSound(sound.id));
  favoriteButton.addEventListener("click", () => toggleFavorite(sound.id));
  volume.addEventListener("input", () => setVolume(sound.id, Number(volume.value)));
  edit.addEventListener("click", () => openEdit(sound.id));
  del.addEventListener("click", () => deleteSound(sound.id));

  return fragment;
}

function renderGroupedSounds(sounds) {
  const groups = new Map();
  for (const sound of sounds) {
    const tags = sound.tags.length ? sound.tags : ["Untagged"];
    for (const tag of tags) {
      if (!groups.has(tag)) groups.set(tag, []);
      groups.get(tag).push(sound);
    }
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => {
      if (a === "Untagged") return 1;
      if (b === "Untagged") return -1;
      return a.localeCompare(b);
    })
    .map(([tag, groupedSounds]) => {
      const section = document.createElement("section");
      section.className = "sound-group";
      const heading = document.createElement("div");
      heading.className = "sound-group-heading";
      const title = document.createElement("h2");
      title.textContent = tag;
      const count = document.createElement("span");
      count.textContent = `${groupedSounds.length} clip${groupedSounds.length === 1 ? "" : "s"}`;
      const grid = document.createElement("div");
      grid.className = "group-grid";
      grid.replaceChildren(...groupedSounds.map(renderSoundCard));
      heading.replaceChildren(title, count);
      section.replaceChildren(heading, grid);
      return section;
    });
}

function renderTags() {
  const tags = Array.from(new Set(state.sounds.flatMap((sound) => sound.tags))).sort((a, b) => a.localeCompare(b));
  const buttons = tags.map((tag) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tag-filter";
    button.classList.toggle("is-active", state.activeTag === tag);
    button.textContent = tag;
    button.addEventListener("click", () => {
      state.activeTag = state.activeTag === tag ? "" : tag;
      render();
    });
    return button;
  });
  els.tagStrip.replaceChildren(...buttons);
}

function renderTagSuggestions() {
  const options = Array.from(new Set(state.sounds.flatMap((sound) => sound.tags)))
    .sort((a, b) => a.localeCompare(b))
    .map((tag) => {
      const option = document.createElement("option");
      option.value = tag;
      return option;
    });
  els.tagSuggestions.replaceChildren(...options);
}

function updateStats() {
  const storageBytes = state.sounds.reduce((total, sound) => total + (sound.size || 0), 0);
  els.soundCount.textContent = `${state.sounds.length} clip${state.sounds.length === 1 ? "" : "s"}`;
  els.loadedStat.textContent = String(state.sounds.length);
  els.playingStat.textContent = String(state.playing.size);
  els.storageStat.textContent = formatBytes(storageBytes);
}

function updateBulkActions(visibleSounds = getVisibleSounds()) {
  const selectedCount = state.selectedIds.size;
  const visibleCount = visibleSounds.length;
  els.bulkBar.classList.toggle("is-hidden", state.sounds.length === 0);
  els.selectionCount.textContent = `${selectedCount} selected`;
  els.selectVisible.disabled = visibleCount === 0;
  els.clearSelection.disabled = selectedCount === 0;
  els.favoriteSelected.disabled = selectedCount === 0;
  els.unfavoriteSelected.disabled = selectedCount === 0;
  els.tagSelected.disabled = selectedCount === 0;
  els.deleteSelected.disabled = selectedCount === 0;
}

function pruneSelection() {
  const knownIds = new Set(state.sounds.map((sound) => sound.id));
  for (const id of state.selectedIds) {
    if (!knownIds.has(id)) state.selectedIds.delete(id);
  }
}

function toggleSelection(id, selected) {
  if (selected) {
    state.selectedIds.add(id);
  } else {
    state.selectedIds.delete(id);
  }
  render();
}

function selectVisibleSounds() {
  const visibleSounds = getVisibleSounds();
  for (const sound of visibleSounds) {
    state.selectedIds.add(sound.id);
  }
  render();
}

function clearSelectedSounds() {
  state.selectedIds.clear();
  render();
}

function getSelectedSounds() {
  return state.sounds.filter((sound) => state.selectedIds.has(sound.id));
}

async function setSelectedFavorite(favorite) {
  const selectedSounds = getSelectedSounds();
  if (!selectedSounds.length) return;
  for (const sound of selectedSounds) {
    sound.favorite = favorite;
    await putSound(sound);
  }
  render();
  showToast(`${favorite ? "Favorited" : "Unfavorited"} ${selectedSounds.length} selected clip${selectedSounds.length === 1 ? "" : "s"}.`);
}

function openBulkTagDialog() {
  const selectedCount = state.selectedIds.size;
  if (!selectedCount) return;
  state.bulkTags = [];
  els.bulkTagInput.value = "";
  els.bulkTagCount.textContent = `${selectedCount} clip${selectedCount === 1 ? "" : "s"} selected.`;
  renderChipEditor(els.bulkTagList, state.bulkTags);
  els.bulkTagDialog.showModal();
}

function closeBulkTagDialog() {
  state.bulkTags = [];
  els.bulkTagInput.value = "";
  els.bulkTagDialog.close();
}

async function applyBulkTags() {
  const tags = addPendingTag(els.bulkTagInput, state.bulkTags);
  if (!tags.length) {
    showToast("Add at least one tag.");
    return;
  }

  const selectedSounds = getSelectedSounds();
  for (const sound of selectedSounds) {
    sound.tags = normalizeTags([...sound.tags, ...tags]);
    await putSound(sound);
  }
  closeBulkTagDialog();
  render();
  showToast(`Tagged ${selectedSounds.length} selected clip${selectedSounds.length === 1 ? "" : "s"}.`);
}

async function deleteSelectedSounds() {
  const selectedSounds = getSelectedSounds();
  if (!selectedSounds.length) return;
  const confirmed = window.confirm(buildDeleteConfirmation({
    count: selectedSounds.length,
    lastExportedAt: readLastLibraryExportedAt()
  }));
  if (!confirmed) return;

  for (const sound of selectedSounds) {
    stopSound(sound.id);
    await removeSound(sound.id);
  }
  state.sounds = state.sounds.filter((sound) => !state.selectedIds.has(sound.id));
  state.selectedIds.clear();
  await syncGlobalHotkeys();
  render();
  showToast(`Deleted ${selectedSounds.length} selected clip${selectedSounds.length === 1 ? "" : "s"}.`);
}

function playRandomVisibleSound() {
  const visible = getVisibleSounds();
  if (!visible.length) {
    showToast("No visible clips to play.");
    return;
  }
  const sound = visible[Math.floor(Math.random() * visible.length)];
  playSound(sound.id);
}

function playSound(id) {
  const sound = state.sounds.find((item) => item.id === id);
  if (!sound) return;
  if (!hasAudioBlob(sound)) {
    showToast(`${sound.name} is missing its audio data. Reimport the clip.`);
    return;
  }

  const url = URL.createObjectURL(sound.blob);
  const audio = new Audio(url);
  const trim = getTrimRange(sound);
  const polish = getAudioPolish(sound);
  const playbackRoute = createPlaybackRoute(audio, sound, polish, trim);
  if (!playbackRoute) {
    audio.volume = Math.min(1, getPlaybackGain(sound, polish));
  }
  audio.addEventListener("ended", () => finishPlayback(id, audio, url));
  audio.addEventListener("loadedmetadata", () => {
    if (trim.start > 0) {
      seekAudio(audio, trim.start);
    }
  }, { once: true });
  if (trim.end !== null) {
    audio.addEventListener("timeupdate", () => {
      if (audio.currentTime >= trim.end) {
        finishPlayback(id, audio, url);
      }
    });
  }
  audio.addEventListener("error", () => {
    finishPlayback(id, audio, url);
    showToast(`Could not play ${sound.name}.`);
  });
  const active = state.playing.get(id) || [];
  const entry = { audio, url, ...playbackRoute };
  active.push(entry);
  state.playing.set(id, active);
  if (trim.start > 0) {
    seekAudio(audio, trim.start);
  }
  setInitialFadeEnvelope(entry, polish);
  applyOutputDeviceToEntry(entry)
    .catch((error) => console.warn("Could not apply output device", error))
    .then(() => startPlayback(entry, sound, polish, trim))
    .catch(() => {
      finishPlayback(id, audio, url);
      showToast("Playback was blocked. Click the clip again.");
    });
  render();
}

function getAudioPolish(sound) {
  return {
    normalize: Boolean(sound.normalize),
    gain: normalizeGain(sound.gain),
    fadeIn: normalizeFade(sound.fadeIn),
    fadeOut: normalizeFade(sound.fadeOut),
    peakAmplitude: normalizePeakAmplitude(sound.peakAmplitude)
  };
}

function getPlaybackGain(sound, polish = getAudioPolish(sound)) {
  const volumeGain = normalizeVolume(sound.volume) / 100;
  const clipGain = polish.gain / 100;
  return volumeGain * clipGain * getNormalizationMultiplier(polish);
}

function getNormalizationMultiplier(polish) {
  if (!polish.normalize || !polish.peakAmplitude) return 1;
  return Math.min(MAX_NORMALIZATION_MULTIPLIER, NORMALIZATION_TARGET / polish.peakAmplitude);
}

function getAudioContext() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;
  if (!playbackAudioContext) {
    playbackAudioContext = new AudioContextConstructor();
  }
  return playbackAudioContext;
}

function createPlaybackRoute(audio, sound, polish, trim) {
  const context = getAudioContext();
  if (!context) return null;

  try {
    const sourceNode = context.createMediaElementSource(audio);
    const polishGainNode = context.createGain();
    const fadeGainNode = context.createGain();
    polishGainNode.gain.value = getPlaybackGain(sound, polish);
    fadeGainNode.gain.value = 1;
    sourceNode.connect(polishGainNode);
    polishGainNode.connect(fadeGainNode);
    fadeGainNode.connect(context.destination);
    audio.volume = 1;
    return { context, sourceNode, polishGainNode, fadeGainNode };
  } catch (error) {
    console.warn("Could not route clip through Web Audio", error);
    return null;
  }
}

async function startPlayback(entry, sound, polish, trim) {
  if (entry.context?.state === "suspended") {
    await entry.context.resume();
  }
  await entry.audio.play();
  scheduleFadeEnvelope(entry, sound, polish, trim);
}

function setInitialFadeEnvelope(entry, polish) {
  if (!entry.fadeGainNode) return;
  entry.fadeGainNode.gain.value = polish.fadeIn > 0 ? 0 : 1;
}

function scheduleFadeEnvelope(entry, sound, polish, trim) {
  if (!entry.fadeGainNode || !entry.context) return;

  const duration = getPlaybackDuration(sound, trim);
  const fadeIn = duration === null ? polish.fadeIn : Math.min(polish.fadeIn, duration);
  const fadeOut = duration === null ? 0 : Math.min(polish.fadeOut, Math.max(0, duration - fadeIn));
  const startTime = entry.context.currentTime;
  const fadeParam = entry.fadeGainNode.gain;

  fadeParam.cancelScheduledValues(startTime);
  if (fadeIn > 0) {
    fadeParam.setValueAtTime(0, startTime);
    fadeParam.linearRampToValueAtTime(1, startTime + fadeIn);
  } else {
    fadeParam.setValueAtTime(1, startTime);
  }

  if (duration !== null && fadeOut > 0) {
    const fadeOutStart = startTime + Math.max(0, duration - fadeOut);
    fadeParam.setValueAtTime(1, fadeOutStart);
    fadeParam.linearRampToValueAtTime(0, startTime + duration);
  }
}

function getPlaybackDuration(sound, trim) {
  const end = trim.end ?? sound.duration;
  return end ? Math.max(0, end - trim.start) : null;
}

function seekAudio(audio, seconds) {
  try {
    audio.currentTime = seconds;
  } catch (error) {
    console.warn("Could not seek audio", error);
  }
}

function finishPlayback(id, audio, url) {
  const entries = state.playing.get(id) || [];
  const finishedEntry = entries.find((entry) => entry.audio === audio);
  cleanupPlaybackEntry(finishedEntry || { audio, url });
  const active = entries.filter((entry) => entry.audio !== audio);
  if (active.length) {
    state.playing.set(id, active);
  } else {
    state.playing.delete(id);
  }
  render();
}

function stopAllSounds() {
  for (const entries of state.playing.values()) {
    for (const entry of entries) {
      cleanupPlaybackEntry(entry);
    }
  }
  state.playing.clear();
  render();
}

function cleanupPlaybackEntry(entry) {
  entry.audio.pause();
  try {
    entry.audio.currentTime = 0;
  } catch (error) {
    console.warn("Could not reset audio playback", error);
  }
  URL.revokeObjectURL(entry.url);
  disconnectAudioNode(entry.sourceNode);
  disconnectAudioNode(entry.polishGainNode);
  disconnectAudioNode(entry.fadeGainNode);
}

function disconnectAudioNode(node) {
  if (!node) return;
  try {
    node.disconnect();
  } catch (error) {
    console.warn("Could not disconnect audio node", error);
  }
}

async function toggleFavorite(id) {
  const sound = state.sounds.find((item) => item.id === id);
  if (!sound) return;
  sound.favorite = !sound.favorite;
  await putSound(sound);
  render();
}

async function setVolume(id, volume) {
  const sound = state.sounds.find((item) => item.id === id);
  if (!sound) return;
  sound.volume = normalizeVolume(volume);
  for (const entry of state.playing.get(id) || []) {
    updatePlaybackGain(entry, sound);
  }
  await putSound(sound);
  updateStats();
}

function updatePlaybackGain(entry, sound) {
  const gain = getPlaybackGain(sound);
  if (entry.polishGainNode) {
    entry.polishGainNode.gain.setValueAtTime(gain, entry.context.currentTime);
  } else {
    entry.audio.volume = Math.min(1, gain);
  }
}

function openEdit(id) {
  const sound = state.sounds.find((item) => item.id === id);
  if (!sound) return;
  state.editingId = id;
  state.editingTags = [...sound.tags];
  els.editName.value = sound.name;
  els.editTagInput.value = "";
  renderChipEditor(els.editTagList, state.editingTags);
  els.editShortcut.value = sound.shortcut || "";
  els.editTrimStart.value = sound.trimStart ? formatTrimInput(sound.trimStart) : "";
  els.editTrimEnd.value = sound.trimEnd ? formatTrimInput(sound.trimEnd) : "";
  els.editNormalize.checked = Boolean(sound.normalize);
  els.editGain.value = formatNumberInput(normalizeGain(sound.gain));
  els.editFadeIn.value = sound.fadeIn ? formatNumberInput(normalizeFade(sound.fadeIn)) : "";
  els.editFadeOut.value = sound.fadeOut ? formatNumberInput(normalizeFade(sound.fadeOut)) : "";
  els.editFavorite.checked = sound.favorite;
  els.dialog.showModal();
}

async function saveEdit() {
  const sound = state.sounds.find((item) => item.id === state.editingId);
  if (!sound) return;
  const shortcut = els.editShortcut.value.trim().slice(0, 1).toLowerCase();
  const shortcutOwner = shortcut && state.sounds.find((item) => item.id !== sound.id && item.shortcut === shortcut);
  if (shortcutOwner) {
    showToast(`Shortcut already used by ${shortcutOwner.name}.`);
    return;
  }
  const trim = readTrimInputs(sound);
  if (trim.error) {
    showToast(trim.error);
    return;
  }
  const polish = readAudioPolishInputs(trim, sound);
  if (polish.error) {
    showToast(polish.error);
    return;
  }
  sound.name = els.editName.value.trim() || sound.name;
  sound.tags = addPendingTag(els.editTagInput, state.editingTags);
  sound.shortcut = shortcut;
  sound.trimStart = trim.start;
  sound.trimEnd = trim.end;
  sound.normalize = polish.normalize;
  sound.gain = polish.gain;
  sound.fadeIn = polish.fadeIn;
  sound.fadeOut = polish.fadeOut;
  if (sound.normalize && !sound.peakAmplitude) {
    sound.peakAmplitude = await measurePeakAmplitude(sound.blob).catch(() => DEFAULT_AUDIO_POLISH.peakAmplitude);
  }
  sound.favorite = els.editFavorite.checked;
  await putSound(sound);
  await syncGlobalHotkeys();
  els.dialog.close();
  render();
}

function openImportOrganizer(sounds) {
  state.importBatchIds = sounds.map((sound) => sound.id);
  state.importTags = [];
  els.importTagInput.value = "";
  els.importCount.textContent = `${sounds.length} sound${sounds.length === 1 ? "" : "s"} imported.`;
  renderChipEditor(els.importTagList, state.importTags);
  els.importDialog.showModal();
}

function closeImportOrganizer() {
  state.importBatchIds = [];
  state.importTags = [];
  els.importTagInput.value = "";
  els.importDialog.close();
}

async function applyImportTags() {
  const tags = addPendingTag(els.importTagInput, state.importTags);
  for (const id of state.importBatchIds) {
    const sound = state.sounds.find((item) => item.id === id);
    if (!sound) continue;
    sound.tags = normalizeTags([...sound.tags, ...tags]);
    await putSound(sound);
  }
  const appliedCount = state.importBatchIds.length;
  closeImportOrganizer();
  render();
  showToast(tags.length ? `Tagged ${appliedCount} imported sound${appliedCount === 1 ? "" : "s"}.` : "Imported sounds left untagged.");
}

function bindTagEditor({ input, getTags, setTags }) {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      setTags(addPendingTag(input, getTags()));
    }
    if (event.key === "Backspace" && !input.value && getTags().length) {
      setTags(getTags().slice(0, -1));
    }
  });
  input.addEventListener("blur", () => {
    setTags(addPendingTag(input, getTags()));
  });
}

function addPendingTag(input, tags) {
  const nextTags = normalizeTags([...tags, input.value]);
  input.value = "";
  return nextTags;
}

function renderChipEditor(container, tags) {
  const chips = tags.map((tag) => {
    const chip = document.createElement("span");
    chip.className = "editable-chip";
    const label = document.createElement("span");
    label.textContent = tag;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${tag}`);
    remove.addEventListener("click", () => {
      if (container === els.editTagList) {
        state.editingTags = state.editingTags.filter((item) => item !== tag);
        renderChipEditor(els.editTagList, state.editingTags);
      } else if (container === els.importTagList) {
        state.importTags = state.importTags.filter((item) => item !== tag);
        renderChipEditor(els.importTagList, state.importTags);
      } else {
        state.bulkTags = state.bulkTags.filter((item) => item !== tag);
        renderChipEditor(els.bulkTagList, state.bulkTags);
      }
    });
    chip.replaceChildren(label, remove);
    return chip;
  });
  container.replaceChildren(...chips);
}

async function deleteSound(id) {
  const sound = state.sounds.find((item) => item.id === id);
  if (!sound) return;
  const confirmed = window.confirm(buildDeleteConfirmation({
    name: sound.name,
    lastExportedAt: readLastLibraryExportedAt()
  }));
  if (!confirmed) return;
  stopSound(id);
  await removeSound(id);
  state.sounds = state.sounds.filter((item) => item.id !== id);
  state.selectedIds.delete(id);
  await syncGlobalHotkeys();
  showToast(`Deleted ${sound.name}.`);
  render();
}

function stopSound(id) {
  for (const entry of state.playing.get(id) || []) {
    cleanupPlaybackEntry(entry);
  }
  state.playing.delete(id);
}

async function hydrateDurations() {
  const recovery = {
    missingAudio: 0,
    decodeFailures: 0
  };
  for (const sound of state.sounds) {
    if (!hasAudioBlob(sound)) {
      recovery.missingAudio += 1;
      continue;
    }
    let changed = false;
    if (!sound.duration) {
      sound.duration = await readDuration(sound.blob).catch(() => {
        recovery.decodeFailures += 1;
        return null;
      });
      changed = Boolean(sound.duration);
    }
    if (!sound.waveform?.length) {
      const analysis = await analyzeAudio(sound.blob).catch(() => {
        recovery.decodeFailures += 1;
        return null;
      });
      if (analysis) {
        sound.waveform = analysis.waveform;
        sound.peakAmplitude = analysis.peakAmplitude;
        changed = true;
      }
    }
    if (sound.normalize && !sound.peakAmplitude) {
      sound.peakAmplitude = await measurePeakAmplitude(sound.blob).catch(() => {
        recovery.decodeFailures += 1;
        return DEFAULT_AUDIO_POLISH.peakAmplitude;
      });
      changed = Boolean(sound.peakAmplitude);
    }
    if (changed) await putSound(sound);
  }
  return recovery;
}

function drawWaveform(canvas, values) {
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#111419";
  ctx.fillRect(0, 0, width, height);
  const bars = values?.length ? values : Array.from({ length: 48 }, (_, index) => 0.12 + (index % 5) * 0.06);
  const gap = 2;
  const barWidth = Math.max(2, (width - gap * (bars.length - 1)) / bars.length);
  bars.forEach((value, index) => {
    const barHeight = Math.max(4, value * (height - 12));
    const x = index * (barWidth + gap);
    const y = (height - barHeight) / 2;
    ctx.fillStyle = value > 0.6 ? "#3ddc97" : "#38bdf8";
    ctx.fillRect(x, y, barWidth, barHeight);
  });
}

function formatDuration(duration) {
  if (!duration) return "--:--";
  const minutes = Math.floor(duration / 60);
  const seconds = Math.floor(duration % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function formatClipDuration(sound) {
  const trim = getTrimRange(sound);
  if (trim.start > 0 || trim.end !== null) {
    const end = trim.end ?? sound.duration;
    const trimmedDuration = end ? Math.max(0, end - trim.start) : null;
    return `${formatDuration(trimmedDuration)} trim`;
  }
  return formatDuration(sound.duration);
}

function formatTrimInput(seconds) {
  return Number(seconds).toFixed(2).replace(/\.?0+$/, "");
}

function formatNumberInput(number) {
  return Number(number).toFixed(2).replace(/\.?0+$/, "");
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

function showToast(message) {
  window.clearTimeout(state.toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  state.toastTimer = window.setTimeout(() => {
    els.toast.classList.remove("is-visible");
  }, 2600);
}
