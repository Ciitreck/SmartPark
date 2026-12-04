/**
 * Plano del estacionamiento. Es el ÚNICO archivo que hay que tocar para
 * agregar cajones, sectores o cambiar qué piezo corresponde a cada cajón.
 *
 * `sensor` es el índice del piezo en el ESP32 (0 = primer piezo). Debe coincidir
 * con el orden de `PINES` / `CAJONES` del sketch en hardware/esp32-piezos.
 */

/** Estado que se dibuja en el mapa. */
export type SpotStatus = 'libre' | 'ocupado' | 'reservado' | 'sinSenal';

export type SpotConfig = {
  /** Número visible del cajón, p. ej. "A-04". El ESP32 y la cámara lo usan como id. */
  id: string;
  /** Índice del piezo que vigila este cajón (opcional si solo lo ve la cámara). */
  sensor?: number;
  /** Cajón apartado: se dibuja distinto cuando está libre. */
  reservedFor?: 'discapacidad' | 'preferente';
};

export type Sector = {
  id: string;
  name: string;
  /** Texto pequeño bajo el nombre: nivel, edificio, zona… */
  area: string;
  /** Cajones por fila; el sector se dibuja en dos filas enfrentadas. */
  columns: number;
  /** Fila de arriba primero, de izquierda a derecha. */
  spots: SpotConfig[];
};

/** Datos del establecimiento que se muestran en la app. */
export const FACILITY = {
  name: 'Campus Central',
  kind: 'Estacionamiento privado',
  access: 'Solo personal, estudiantes y visitas registradas.',
};

export const SECTORS: Sector[] = [
  {
    id: 'A',
    name: 'Sector A',
    area: 'Maqueta · 6 piezos',
    columns: 3,
    spots: [
      { id: 'A-01', sensor: 0, reservedFor: 'discapacidad' },
      { id: 'A-02', sensor: 1 },
      { id: 'A-03', sensor: 2 },
      { id: 'A-04', sensor: 3 },
      { id: 'A-05', sensor: 4 },
      { id: 'A-06', sensor: 5, reservedFor: 'preferente' },
    ],
  },
  // Para crecer, agrega otro sector aquí, por ejemplo:
  // { id: 'B', name: 'Sector B', area: 'Edificio de Ingeniería', columns: 5, spots: [{ id: 'B-01', sensor: 6 }, …] },
];

/** Cajón ya ubicado en el mapa. */
export type SpotPlace = SpotConfig & {
  sector: string;
  /** 1 = fila de arriba del carril, 2 = fila de abajo */
  row: 1 | 2;
  position: number;
};

export const SPOTS: SpotPlace[] = SECTORS.flatMap((sector) =>
  sector.spots.map((spot, i) => ({
    ...spot,
    sector: sector.id,
    row: i < sector.columns ? 1 : 2,
    position: (i % sector.columns) + 1,
  }))
);

/** Cajón con su estado en vivo, listo para dibujar. */
export type ParkingSpace = SpotPlace & {
  status: SpotStatus;
  /** Hay un auto encima (aunque el cajón sea reservado). */
  occupied: boolean;
  /** Momento (ms) en que se ocupó, si está ocupado */
  since?: number;
  /** Última lectura cruda del piezo (0–4095 en el ADC del ESP32) */
  reading?: number;
  /** Quién lo detectó ocupado */
  detectedBy: DetectionSource[];
};

/** Fuentes que pueden avisar que un cajón está ocupado. */
export type DetectionSource = 'piezo' | 'camara' | 'manual';
