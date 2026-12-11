import { create } from 'zustand';

/**
 * `poiana.device.v1` (doc 17 §7, Phase 16): this board is paired to one class. It holds the class's id and name only —
 * never an adult's name or address; the device session itself is an HttpOnly cookie the app cannot read. Its presence
 * puts the board in account mode for sync, without any adult being signed in on it.
 */
export const DEVICE_KEY = 'poiana.device.v1';
export interface PairedDevice { v: 1; id: string; classId: string; className: string }

function read(): PairedDevice | null {
  try {
    const v = JSON.parse(localStorage.getItem(DEVICE_KEY) ?? 'null') as Partial<PairedDevice> | null;
    if (v?.v === 1 && typeof v.id === 'string' && typeof v.classId === 'string' && typeof v.className === 'string') return v as PairedDevice;
  } catch { /* unreadable: not paired */ }
  return null;
}

export const useDevice = create<{ device: PairedDevice | null; set(d: PairedDevice | null): void }>()((set) => ({
  device: read(),
  set(device) {
    try { if (device) localStorage.setItem(DEVICE_KEY, JSON.stringify(device)); else localStorage.removeItem(DEVICE_KEY); } catch { /* memory still applies */ }
    set({ device });
  },
}));
