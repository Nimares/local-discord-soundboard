export const DB_NAME = "local-sound-board";
export const APP_VERSION = "1.0.0-rc.1";
export const DB_VERSION = 1;
export const STORE_NAME = "sounds";
export const THEME_STORAGE_KEY = "sound-board-theme";
export const BACKUP_FORMAT_VERSION = 1;
export const SHORTCUT_KEYS = "1234567890qwertyuiopasdfghjklzxcvbnm";
export const AUDIO_EXTENSIONS = new Set(["mp3", "wav", "ogg", "flac", "m4a", "aac", "opus", "webm"]);
export const DEFAULT_AUDIO_POLISH = {
  normalize: false,
  gain: 100,
  fadeIn: 0,
  fadeOut: 0,
  peakAmplitude: null
};
export const DEFAULT_VOLUME_PERCENT = 100;
export const MAX_VOLUME_PERCENT = 150;
export const MAX_GAIN_PERCENT = 300;
export const MAX_FADE_SECONDS = 30;
export const NORMALIZATION_TARGET = 0.95;
export const MAX_NORMALIZATION_MULTIPLIER = 4;
