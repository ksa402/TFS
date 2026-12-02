/** Failure-tolerant localStorage wrapper; every key is prefixed with "tfs.". */

const PREFIX = 'tfs.';

function read(fullKey) {
  try {
    return window.localStorage.getItem(fullKey);
  } catch {
    return null;
  }
}

function write(fullKey, value) {
  try {
    window.localStorage.setItem(fullKey, value);
    return true;
  } catch {
    return false;
  }
}

export const storage = {
  /** Read and JSON-parse a namespaced value. Returns `fallback` when missing or invalid. */
  get(key, fallback = null) {
    const raw = read(PREFIX + key);
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  /** JSON-serialise and write a namespaced value. Returns false if storage is full or blocked. */
  set(key, value) {
    return write(PREFIX + key, JSON.stringify(value));
  },

  remove(key) {
    try {
      window.localStorage.removeItem(PREFIX + key);
    } catch { /* ignore */ }
  },

  has(key) {
    return read(PREFIX + key) !== null;
  },
};
