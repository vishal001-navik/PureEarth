import { INITIAL_STATE, SEED_VERSION } from '../data/seed';
import type { PureEarthState } from '../types';

const STORAGE_KEY = 'pureearth_state_v1';

export function loadState(): PureEarthState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_STATE);
    const parsed = JSON.parse(raw) as Partial<PureEarthState>;
    if (!parsed || !Array.isArray(parsed.services) || !parsed.settings) {
      return structuredClone(INITIAL_STATE);
    }
    return {
      version: parsed.version ?? SEED_VERSION,
      services: parsed.services,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : INITIAL_STATE.bookings,
      gardeners: Array.isArray(parsed.gardeners) ? parsed.gardeners : INITIAL_STATE.gardeners,
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : INITIAL_STATE.coupons,
      settings: {
        ...INITIAL_STATE.settings,
        ...parsed.settings,
      },
      lastSyncedAt: parsed.lastSyncedAt,
    };
  } catch {
    return structuredClone(INITIAL_STATE);
  }
}

export function saveState(state: PureEarthState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private mode fallback — state stays in memory
  }
}

export function resetState(): PureEarthState {
  const fresh = structuredClone(INITIAL_STATE);
  saveState(fresh);
  return fresh;
}

export async function pushStateToServer(
  backendUrl: string,
  state: PureEarthState
): Promise<{ ok: boolean; error?: string }> {
  const url = backendUrl.trim().replace(/\/+$/, '');
  if (!url) return { ok: false, error: 'Backend URL not configured' };
  try {
    const res = await fetch(`${url}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    if (!res.ok) return { ok: false, error: `Server responded ${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function pullStateFromServer(
  backendUrl: string
): Promise<{ ok: boolean; state?: PureEarthState; error?: string }> {
  const url = backendUrl.trim().replace(/\/+$/, '');
  if (!url) return { ok: false, error: 'Backend URL not configured' };
  try {
    const res = await fetch(`${url}/api/state`);
    if (!res.ok) return { ok: false, error: `Server responded ${res.status}` };
    const data = (await res.json()) as PureEarthState;
    if (!data || !Array.isArray(data.services) || !data.settings) {
      return { ok: false, error: 'Invalid server state format' };
    }
    return { ok: true, state: data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export function downloadBackupJson(state: PureEarthState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pureearth-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
