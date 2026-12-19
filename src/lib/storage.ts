import {
  GARAGE_STORAGE_KEY,
  PENDING_IDENTIFICATION_KEY,
  parsePendingIdentification,
  parseSavedGarage,
  serializePendingIdentification,
  serializeSavedGarage,
  type PendingIdentification,
  type SavedGarage,
} from "@/domain/garage-storage";

/**
 * Browser storage access (SPEC §7): saved garage in localStorage, pending identification in
 * sessionStorage (upload step → review step). Everything read back is zod-validated in the
 * domain schemas; invalid or stale data is treated as absent. The photo copy shown in the
 * garage stays on the rider's device.
 */

// useSyncExternalStore requires a cached snapshot: returning a freshly parsed object on every
// call makes React re-render forever ("getSnapshot should be cached") and crashes the page.
// Cache by the raw stored string so identity is stable until storage actually changes.
let savedGarageCache: { raw: string | null; value: SavedGarage | null } | null = null;
let pendingCache: { raw: string | null; value: PendingIdentification | null } | null = null;

export function loadSavedGarage(): SavedGarage | null {
  try {
    const raw = window.localStorage.getItem(GARAGE_STORAGE_KEY);
    if (savedGarageCache && savedGarageCache.raw === raw) return savedGarageCache.value;
    const value = parseSavedGarage(raw);
    savedGarageCache = { raw, value };
    return value;
  } catch {
    return null;
  }
}

/** Returns false when the write failed (quota, private mode) so the UI can say so honestly. */
export function saveGarage(garage: SavedGarage): boolean {
  try {
    window.localStorage.setItem(GARAGE_STORAGE_KEY, serializeSavedGarage(garage));
    savedGarageCache = null;
    return true;
  } catch {
    return false;
  }
}

export function clearSavedGarage(): void {
  try {
    window.localStorage.removeItem(GARAGE_STORAGE_KEY);
    savedGarageCache = null;
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}

export function loadPendingIdentification(): PendingIdentification | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_IDENTIFICATION_KEY);
    if (pendingCache && pendingCache.raw === raw) return pendingCache.value;
    const value = parsePendingIdentification(raw);
    pendingCache = { raw, value };
    return value;
  } catch {
    return null;
  }
}

export function savePendingIdentification(pending: PendingIdentification): boolean {
  try {
    window.sessionStorage.setItem(
      PENDING_IDENTIFICATION_KEY,
      serializePendingIdentification(pending),
    );
    pendingCache = null;
    return true;
  } catch {
    return false;
  }
}

export function clearPendingIdentification(): void {
  try {
    window.sessionStorage.removeItem(PENDING_IDENTIFICATION_KEY);
    pendingCache = null;
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}
