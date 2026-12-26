/**
 * Safe versioned localStorage helpers.
 * Handles corrupted JSON, mismatched versions, SSR environments and
 * private-mode quota failures cleanly without throwing.
 */

export const STORAGE_SCHEMA_VERSION = 1;

function canUseStorage(storageObj) {
  if (storageObj) return true;
  return typeof window !== "undefined" && Boolean(window.localStorage);
}

function getStorage(storageObj) {
  if (storageObj) return storageObj;
  if (typeof window !== "undefined") return window.localStorage;
  return null;
}

export function readVersionedStorage(
  key,
  { expectedVersion = STORAGE_SCHEMA_VERSION, fallback = null, validate = null, storage = null } = {}
) {
  if (!canUseStorage(storage)) return fallback;
  try {
    const raw = getStorage(storage).getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);

    // Accept versioned envelope { version, data }
    if (
      parsed &&
      typeof parsed === "object" &&
      "version" in parsed &&
      "data" in parsed
    ) {
      if (parsed.version !== expectedVersion) return fallback;
      if (validate && !validate(parsed.data)) return fallback;
      return parsed.data;
    }

    // Legacy unversioned array support (e.g. Phase 1B recentSearches / recentlyViewed)
    if (Array.isArray(parsed) && (!validate || validate(parsed))) {
      return parsed;
    }

    return fallback;
  } catch {
    return fallback;
  }
}

export function writeVersionedStorage(
  key,
  data,
  { version = STORAGE_SCHEMA_VERSION, storage = null } = {}
) {
  if (!canUseStorage(storage)) return false;
  try {
    const payload = JSON.stringify({
      version,
      updatedAt: new Date().toISOString(),
      data,
    });
    getStorage(storage).setItem(key, payload);
    return true;
  } catch {
    return false;
  }
}

export function removeStorageKey(key, { storage = null } = {}) {
  if (!canUseStorage(storage)) return false;
  try {
    getStorage(storage).removeItem(key);
    return true;
  } catch {
    return false;
  }
}
