/**
 * Conexión con los detectores (ESP32 con piezos y, más adelante, la cámara con IA).
 *
 * Ambos hablan el mismo idioma: la app hace `GET <url>` cada segundo y espera JSON.
 * Se aceptan dos formas; el ESP32 de hardware/esp32-piezos usa la primera.
 *
 * 1) Por cajón (recomendada):
 *    { "dispositivo": "esp32-maqueta", "cajones": [ { "id": "A-01", "ocupado": true, "lectura": 1830 } ] }
 *    - `lectura` (opcional): valor crudo del sensor, para la gráfica en vivo.
 *    - `ok` (opcional): false si ese sensor falla; el cajón se muestra "Sin señal".
 *
 * 2) Por índice de piezo (la más corta para Arduino):
 *    { "sensores": [1, 0, 0, 1, 0, 0], "lecturas": [1830, 12, 40, 2200, 5, 9] }
 *    El índice es el `sensor` de cada cajón en constants/parking-layout.ts.
 */

import { SPOTS } from '@/constants/parking-layout';

export type SourceKind = 'piezo' | 'camara';

export type SpotReport = { occupied: boolean; reading?: number; ok: boolean };

export type SourceReport = {
  device?: string;
  /** Lo que dijo la fuente de cada cajón, por id */
  spots: Record<string, SpotReport>;
};

/** Ruta que se agrega si el usuario solo escribe la IP. */
export const DEFAULT_PATH = '/api/cajones';

/** "192.168.1.50" → "http://192.168.1.50/api/cajones" */
export function normalizeUrl(input: string) {
  let url = input.trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) url = `http://${url}`;
  const afterHost = url.replace(/^https?:\/\/[^/]+/i, '');
  if (afterHost === '' || afterHost === '/') url = url.replace(/\/$/, '') + DEFAULT_PATH;
  return url;
}

const truthy = (v: unknown) => v === true || v === 1 || v === '1' || v === 'ocupado' || v === 'true';

/** Convierte cualquiera de los dos formatos en un reporte por cajón. */
export function parseReport(json: unknown): SourceReport {
  if (!json || typeof json !== 'object') throw new Error('La respuesta no es JSON válido');
  const data = json as Record<string, unknown>;
  const spots: Record<string, SpotReport> = {};

  if (Array.isArray(data.cajones)) {
    for (const item of data.cajones) {
      if (!item || typeof item !== 'object') continue;
      const c = item as Record<string, unknown>;
      if (typeof c.id !== 'string') continue;
      spots[c.id] = {
        occupied: truthy(c.ocupado),
        reading: typeof c.lectura === 'number' ? c.lectura : undefined,
        ok: c.ok !== false,
      };
    }
  } else if (Array.isArray(data.sensores)) {
    const readings = Array.isArray(data.lecturas) ? data.lecturas : [];
    for (const spot of SPOTS) {
      if (spot.sensor === undefined || spot.sensor >= data.sensores.length) continue;
      const value = data.sensores[spot.sensor];
      const reading = readings[spot.sensor];
      spots[spot.id] = {
        occupied: truthy(value),
        reading: typeof reading === 'number' ? reading : undefined,
        ok: value !== null && value !== -1,
      };
    }
  } else {
    throw new Error('Falta "cajones" o "sensores" en la respuesta');
  }

  return { device: typeof data.dispositivo === 'string' ? data.dispositivo : undefined, spots };
}

/** Pide el estado a una fuente; corta a los `timeoutMs` para no colgar la app. */
export async function fetchReport(url: string, timeoutMs = 2500): Promise<SourceReport> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`El dispositivo respondió ${res.status}`);
    return parseReport(await res.json());
  } catch (e) {
    if (controller.signal.aborted) throw new Error('No responde (revisa la IP y que estén en la misma red Wi-Fi)');
    if (e instanceof Error && e.message.startsWith('Failed to fetch')) throw new Error('No se pudo conectar');
    throw e instanceof Error ? e : new Error('No se pudo conectar');
  } finally {
    clearTimeout(timer);
  }
}

/** Valor máximo del ADC de 12 bits del ESP32, para dibujar las barras. */
export const READING_MAX = 4095;
