import { kv } from '@/lib/kv';

import { SPOTS, type DetectionSource } from '@/constants/parking-layout';
import type { SourceKind } from '@/lib/sensors';

const STATE_KEY = 'smartpark.state.v3';
const SETTINGS_KEY = 'smartpark.sensores.v1';

/** Lo último que se sabe de un cajón. */
export type SpotLive = {
  occupied: boolean;
  since?: number;
  reading?: number;
  detectedBy: DetectionSource[];
  /** false si ninguna fuente activa reporta este cajón */
  online: boolean;
};

/** Una ocupación terminada (para el panel: rotación y tiempo promedio). */
export type Occupancy = { spotId: string; start: number; end: number };

export type ParkingState = {
  live: Record<string, SpotLive>;
  history: Occupancy[];
};

export type SourceSettings = { enabled: boolean; url: string };

export type SensorSettings = {
  /** "simulacion": se marcan los cajones a mano. "dispositivos": se leen del ESP32 / cámara. */
  mode: 'simulacion' | 'dispositivos';
  sources: Record<SourceKind, SourceSettings>;
  /** Cada cuánto se le pregunta a los dispositivos */
  intervalMs: number;
};

export const DEFAULT_SETTINGS: SensorSettings = {
  mode: 'simulacion',
  sources: {
    piezo: { enabled: true, url: '' },
    camara: { enabled: false, url: '' },
  },
  intervalMs: 1000,
};

/** Ejemplo para el modo simulación: dos cajones ocupados. */
function initialLive(now: number): Record<string, SpotLive> {
  const demo: Record<string, number> = { 'A-02': 35, 'A-04': 12 };
  return Object.fromEntries(
    SPOTS.map((s) => {
      const minutes = demo[s.id];
      const occupied = minutes !== undefined;
      return [
        s.id,
        {
          occupied,
          since: occupied ? now - minutes * 60_000 : undefined,
          detectedBy: occupied ? ['manual'] : [],
          online: true,
        } satisfies SpotLive,
      ];
    })
  );
}

function read<T>(key: string): Partial<T> | null {
  try {
    const raw = kv.get(key);
    return raw ? (JSON.parse(raw) as Partial<T>) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    kv.set(key, JSON.stringify(value));
  } catch {
    // Si no se puede guardar, la app sigue funcionando con lo que hay en memoria
  }
}

/** Estado guardado; los cajones nuevos del plano empiezan libres. */
export function loadState(): ParkingState {
  const fresh = initialLive(Date.now());
  const saved = read<ParkingState>(STATE_KEY);
  if (!saved?.live) return { live: fresh, history: [] };
  const live = Object.fromEntries(
    SPOTS.map((s) => [s.id, saved.live?.[s.id] ?? { occupied: false, detectedBy: [], online: true }])
  );
  return { live, history: Array.isArray(saved.history) ? saved.history : [] };
}

export const saveState = (state: ParkingState) => write(STATE_KEY, state);

export function loadSettings(): SensorSettings {
  const saved = read<SensorSettings>(SETTINGS_KEY);
  if (!saved) return DEFAULT_SETTINGS;
  return {
    mode: saved.mode === 'dispositivos' ? 'dispositivos' : 'simulacion',
    sources: {
      piezo: { ...DEFAULT_SETTINGS.sources.piezo, ...saved.sources?.piezo },
      camara: { ...DEFAULT_SETTINGS.sources.camara, ...saved.sources?.camara },
    },
    intervalMs: saved.intervalMs ?? DEFAULT_SETTINGS.intervalMs,
  };
}

export const saveSettings = (settings: SensorSettings) => write(SETTINGS_KEY, settings);
