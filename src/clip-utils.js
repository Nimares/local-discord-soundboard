import {
  AUDIO_EXTENSIONS,
  DEFAULT_AUDIO_POLISH,
  DEFAULT_VOLUME_PERCENT,
  MAX_FADE_SECONDS,
  MAX_GAIN_PERCENT,
  MAX_VOLUME_PERCENT
} from "./config.js";

export function safeNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function safePositiveNumber(value, fallback) {
  const number = safeNumber(value, fallback);
  return number > 0 ? number : fallback;
}

export function clampNumber(value, min, max, fallback) {
  const number = safeNumber(value, fallback);
  return Math.min(max, Math.max(min, number));
}

export function normalizeWaveform(waveform) {
  if (!Array.isArray(waveform)) return [];
  return waveform
    .map((value) => clampNumber(value, 0, 1, 0))
    .filter((value) => Number.isFinite(value));
}

export function normalizeGain(value) {
  return clampNumber(value, 0, MAX_GAIN_PERCENT, DEFAULT_AUDIO_POLISH.gain);
}

export function normalizeVolume(value) {
  return clampNumber(value, 0, MAX_VOLUME_PERCENT, DEFAULT_VOLUME_PERCENT);
}

export function normalizeFade(value) {
  return clampNumber(value, 0, MAX_FADE_SECONDS, 0);
}

export function normalizePeakAmplitude(value) {
  const peak = safeNumber(value, DEFAULT_AUDIO_POLISH.peakAmplitude);
  return peak > 0 && peak <= 1 ? peak : DEFAULT_AUDIO_POLISH.peakAmplitude;
}

export function normalizeTrimRange(startValue, endValue, duration) {
  const maxDuration = safePositiveNumber(duration, null);
  const start = clampNumber(startValue, 0, maxDuration ?? Number.MAX_SAFE_INTEGER, 0);
  const end = safePositiveNumber(endValue, null);
  const trimmedEnd = end === null ? null : clampNumber(end, 0, maxDuration ?? Number.MAX_SAFE_INTEGER, null);
  return {
    start,
    end: trimmedEnd !== null && trimmedEnd > start ? trimmedEnd : null
  };
}

export function applyTrimValues(sound, startValue, endValue) {
  const trim = normalizeTrimRange(startValue, endValue, sound.duration);
  sound.trimStart = trim.start;
  sound.trimEnd = trim.end;
}

export function getTrimRange(sound) {
  return normalizeTrimRange(sound.trimStart ?? 0, sound.trimEnd ?? null, sound.duration);
}

export function isAudioFile(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  return file.type.startsWith("audio/") || AUDIO_EXTENSIONS.has(extension);
}

export function cleanFileName(name) {
  return name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim() || "Untitled";
}

export function uniqueName(baseName, existingNames) {
  let name = baseName;
  let index = 2;
  while (existingNames.has(name.toLowerCase())) {
    name = `${baseName} ${index}`;
    index += 1;
  }
  return name;
}

export function guessMimeType(fileName) {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (extension === "mp3") return "audio/mpeg";
  if (extension === "m4a") return "audio/mp4";
  if (extension === "opus") return "audio/opus";
  if (extension) return `audio/${extension}`;
  return "application/octet-stream";
}

export function normalizeTags(tags) {
  return tags
    .flatMap((tag) => String(tag).split(","))
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean)
    .filter((tag, index, allTags) => allTags.indexOf(tag) === index);
}
