import { isValidSession } from './session.js';

export const STORAGE_KEY = 'schuettelbox.session';
const VERSION = 1;

export function serializeSession(session) {
  return JSON.stringify({ version: VERSION, session });
}

export function deserializeSession(value) {
  try {
    const record = JSON.parse(value);
    if (record?.version === VERSION && isValidSession(record.session)) return record.session;
  } catch {
    // Invalid records are treated as a first visit.
  }
  return null;
}

export function loadSession(storage) {
  try {
    return deserializeSession((storage ?? globalThis.localStorage).getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveSession(session, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, serializeSession(session));
    return true;
  } catch {
    return false;
  }
}
