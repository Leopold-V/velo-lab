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

export function loadSavedGarage(): SavedGarage | null {
  try {
    return parseSavedGarage(window.localStorage.getItem(GARAGE_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Returns false when the write failed (quota, private mode) so the UI can say so honestly. */
export function saveGarage(garage: SavedGarage): boolean {
  try {
    window.localStorage.setItem(GARAGE_STORAGE_KEY, serializeSavedGarage(garage));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedGarage(): void {
  try {
    window.localStorage.removeItem(GARAGE_STORAGE_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}

export function loadPendingIdentification(): PendingIdentification | null {
  try {
    return parsePendingIdentification(window.sessionStorage.getItem(PENDING_IDENTIFICATION_KEY));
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
    return true;
  } catch {
    return false;
  }
}

export function clearPendingIdentification(): void {
  try {
    window.sessionStorage.removeItem(PENDING_IDENTIFICATION_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}
