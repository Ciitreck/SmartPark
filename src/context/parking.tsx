import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { SPOTS, type ParkingSpace, type SpotPlace } from '@/constants/parking-layout';
import {
  loadSettings,
  loadState,
  saveSettings,
  saveState,
  type Occupancy,
  type ParkingState,
  type SensorSettings,
  type SpotLive,
} from '@/lib/parking-store';
import { fetchReport, normalizeUrl, type SourceKind, type SourceReport } from '@/lib/sensors';

export const SOURCE_KINDS: SourceKind[] = ['piezo', 'camara'];

export type Connection = {
  /** URL a la que corresponde este estado */
  url: string;
  device?: string;
  lastOk?: number;
  error?: string;
};

export type ConnectionState = 'apagado' | 'conectando' | 'conectado' | 'error';

type ParkingContextValue = {
  spaces: ParkingSpace[];
  history: Occupancy[];
  settings: SensorSettings;
  updateSettings: (next: SensorSettings) => void;
  /** Estado de la conexión con cada fuente */
  connectionOf: (kind: SourceKind) => { state: ConnectionState } & Partial<Connection>;
  /** Solo en modo simulación: libera u ocupa un cajón a mano. */
  toggleSpot: (spotId: string) => void;
};

const ParkingContext = createContext<ParkingContextValue | null>(null);

export function ParkingProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<ParkingState>(loadState);
  const [settings, setSettings] = useState<SensorSettings>(loadSettings);
  const [connections, setConnections] = useState<Partial<Record<SourceKind, Connection>>>({});

  // Se conserva al cerrar la app
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Pregunta a los dispositivos cada `intervalMs` (sin encimar peticiones)
  useEffect(() => {
    if (settings.mode !== 'dispositivos') return;
    const active = SOURCE_KINDS.filter((k) => settings.sources[k].enabled && settings.sources[k].url.trim());
    if (!active.length) return;

    const urls = Object.fromEntries(active.map((k) => [k, normalizeUrl(settings.sources[k].url)]));
    const latest: Partial<Record<SourceKind, { at: number; report: SourceReport }>> = {};
    const staleMs = Math.max(5000, settings.intervalMs * 4);
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      const results = await Promise.allSettled(active.map((k) => fetchReport(urls[k])));
      if (cancelled) return;
      const now = Date.now();

      setConnections((prev) => {
        const next = { ...prev };
        results.forEach((r, i) => {
          const kind = active[i];
          if (r.status === 'fulfilled') {
            latest[kind] = { at: now, report: r.value };
            next[kind] = { url: urls[kind], device: r.value.device, lastOk: now };
          } else {
            const before = prev[kind]?.url === urls[kind] ? prev[kind] : undefined;
            next[kind] = { ...before, url: urls[kind], error: (r.reason as Error).message };
          }
        });
        return next;
      });

      const fresh = active.flatMap((k) => {
        const entry = latest[k];
        return entry && now - entry.at <= staleMs ? [{ kind: k, report: entry.report }] : [];
      });
      setState((prev) => applyReports(prev, fresh, now));

      timer = setTimeout(tick, settings.intervalMs);
    };

    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [settings]);

  const updateSettings = (next: SensorSettings) => {
    setSettings(next);
    saveSettings(next);
    // Al pasar a dispositivos se olvida lo simulado: cada cajón espera su primer reporte
    if (next.mode === 'dispositivos' && settings.mode !== 'dispositivos') {
      setState((prev) => ({
        ...prev,
        live: mapLive(prev.live, () => ({ occupied: false, detectedBy: [], online: false })),
      }));
    }
    // Al volver a simulación, todos los cajones vuelven a "tener señal"
    if (next.mode === 'simulacion') {
      setState((prev) => ({
        ...prev,
        live: mapLive(prev.live, (l) => ({ ...l, online: true, detectedBy: l.occupied ? ['manual'] : [] })),
      }));
    }
  };

  const toggleSpot = (spotId: string) => {
    if (settings.mode !== 'simulacion') return;
    const now = Date.now();
    setState((prev) => {
      const current = prev.live[spotId];
      if (!current) return prev;
      return withSpot(prev, spotId, !current.occupied, now, { detectedBy: current.occupied ? [] : ['manual'], online: true });
    });
  };

  const connectionOf = (kind: SourceKind) => {
    const source = settings.sources[kind];
    if (settings.mode !== 'dispositivos' || !source.enabled || !source.url.trim()) return { state: 'apagado' as const };
    const conn = connections[kind];
    if (!conn || conn.url !== normalizeUrl(source.url)) return { state: 'conectando' as const };
    const state: ConnectionState = conn.error ? 'error' : 'conectado';
    return { state, ...conn };
  };

  const spaces = SPOTS.map((place) => toSpace(place, state.live[place.id]));

  return (
    <ParkingContext value={{ spaces, history: state.history, settings, updateSettings, connectionOf, toggleSpot }}>
      {children}
    </ParkingContext>
  );
}

function toSpace(place: SpotPlace, live: SpotLive | undefined): ParkingSpace {
  const l = live ?? { occupied: false, detectedBy: [], online: true };
  const status = !l.online ? 'sinSenal' : l.occupied ? 'ocupado' : place.reservedFor ? 'reservado' : 'libre';
  return { ...place, status, occupied: l.occupied, since: l.since, reading: l.reading, detectedBy: l.detectedBy };
}

function mapLive(live: Record<string, SpotLive>, fn: (l: SpotLive) => SpotLive) {
  return Object.fromEntries(Object.entries(live).map(([id, l]) => [id, fn(l)]));
}

/** Cambia un cajón y, si se liberó, guarda la ocupación en el historial. */
function withSpot(
  prev: ParkingState,
  spotId: string,
  occupied: boolean,
  now: number,
  extra: Partial<SpotLive>
): ParkingState {
  const before = prev.live[spotId];
  let history = prev.history;
  let since = before.since;
  if (!before.occupied && occupied) since = now;
  if (before.occupied && !occupied) {
    history = [...history, { spotId, start: before.since ?? now, end: now }].slice(-300);
    since = undefined;
  }
  return { history, live: { ...prev.live, [spotId]: { ...before, ...extra, occupied, since } } };
}

/**
 * Junta lo que dicen las fuentes: un cajón está ocupado si CUALQUIERA lo ve ocupado
 * (piezo o cámara). Si ninguna fuente lo reporta, queda "Sin señal".
 */
function applyReports(prev: ParkingState, fresh: { kind: SourceKind; report: SourceReport }[], now: number) {
  let next = prev;
  for (const place of SPOTS) {
    const reports = fresh.flatMap(({ kind, report }) => {
      const r = report.spots[place.id];
      return r && r.ok ? [{ kind, ...r }] : [];
    });
    const before = next.live[place.id];
    if (!reports.length) {
      if (before.online) next = { ...next, live: { ...next.live, [place.id]: { ...before, online: false, reading: undefined } } };
      continue;
    }
    const occupied = reports.some((r) => r.occupied);
    next = withSpot(next, place.id, occupied, now, {
      online: true,
      detectedBy: reports.filter((r) => r.occupied).map((r) => r.kind),
      reading: reports.find((r) => r.kind === 'piezo')?.reading,
    });
  }
  return next;
}

export function useParking() {
  const value = use(ParkingContext);
  if (!value) throw new Error('useParking debe usarse dentro de <ParkingProvider>');
  return value;
}
