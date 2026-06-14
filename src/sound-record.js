import {
  DEFAULT_AUDIO_POLISH,
  DEFAULT_VOLUME_PERCENT
} from "./config.js";
import {
  applyTrimValues,
  normalizeFade,
  normalizeGain,
  normalizePeakAmplitude,
  normalizeTags,
  normalizeVolume,
  normalizeWaveform,
  safeNumber,
  safePositiveNumber
} from "./clip-utils.js";

export function normalizeSoundRecord(input) {
  const sound = {
    id: typeof input.id === "string" && input.id.trim() ? input.id : crypto.randomUUID(),
    name: typeof input.name === "string" && input.name.trim() ? input.name.trim() : "Untitled",
    fileName: typeof input.fileName === "string" && input.fileName.trim() ? input.fileName.trim() : "Untitled",
    type: typeof input.type === "string" && input.type ? input.type : "application/octet-stream",
    size: safeNumber(input.size, 0),
    blob: input.blob,
    tags: normalizeTags(Array.isArray(input.tags) ? input.tags : []),
    favorite: Boolean(input.favorite),
    volume: normalizeVolume(input.volume ?? DEFAULT_VOLUME_PERCENT),
    shortcut: typeof input.shortcut === "string" ? input.shortcut.trim().slice(0, 1).toLowerCase() : "",
    createdAt: safePositiveNumber(input.createdAt, Date.now()),
    duration: safePositiveNumber(input.duration, null),
    trimStart: 0,
    trimEnd: null,
    normalize: Boolean(input.normalize ?? DEFAULT_AUDIO_POLISH.normalize),
    gain: normalizeGain(input.gain ?? DEFAULT_AUDIO_POLISH.gain),
    fadeIn: normalizeFade(input.fadeIn ?? DEFAULT_AUDIO_POLISH.fadeIn),
    fadeOut: normalizeFade(input.fadeOut ?? DEFAULT_AUDIO_POLISH.fadeOut),
    peakAmplitude: normalizePeakAmplitude(input.peakAmplitude ?? DEFAULT_AUDIO_POLISH.peakAmplitude),
    waveform: normalizeWaveform(input.waveform)
  };

  applyTrimValues(sound, safeNumber(input.trimStart, 0), safePositiveNumber(input.trimEnd, null));
  return sound;
}
