export const LAST_LIBRARY_EXPORT_STORAGE_KEY = "sound-board-last-library-export";
export const BACKUP_REMINDER_DAYS = 7;

export function markLibraryExported(storage = window.localStorage, now = Date.now()) {
  storage.setItem(LAST_LIBRARY_EXPORT_STORAGE_KEY, new Date(now).toISOString());
}

export function readLastLibraryExportedAt(storage = window.localStorage) {
  const value = storage.getItem(LAST_LIBRARY_EXPORT_STORAGE_KEY);
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function needsBackupReminder(lastExportedAt, now = Date.now()) {
  if (!lastExportedAt) return true;
  return now - lastExportedAt > BACKUP_REMINDER_DAYS * 24 * 60 * 60 * 1000;
}

export function buildDeleteConfirmation({ count = 1, name = "", lastExportedAt = null, now = Date.now() } = {}) {
  const target = name ? `"${name}"` : `${count} selected clip${count === 1 ? "" : "s"}`;
  const lines = [
    `Delete ${target} from this board?`,
    "This cannot be undone."
  ];
  if (needsBackupReminder(lastExportedAt, now)) {
    lines.push(`No library backup is recorded from the last ${BACKUP_REMINDER_DAYS} days. Export Library first if you need a rollback point.`);
  }
  return lines.join("\n\n");
}
