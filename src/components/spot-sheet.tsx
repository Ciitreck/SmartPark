import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SECTORS, type DetectionSource, type ParkingSpace } from '@/constants/parking-layout';
import { Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration, formatTime } from '@/lib/format';

import { spotColors, STATUS_LABEL } from './parking-spot';
import { ThemedText } from './themed-text';
import { BottomSheet } from './ui/bottom-sheet';
import { Button } from './ui/button';
import { Icon, type IconName } from './ui/icon';
import { SensorBar } from './ui/sensor-bar';

type Props = {
  space: ParkingSpace | null;
  now: number;
  simulating: boolean;
  onClose: () => void;
  onToggle: (id: string) => void;
};

export const SOURCE_LABEL: Record<DetectionSource, { label: string; icon: IconName }> = {
  piezo: { label: 'Sensor de peso', icon: 'sensor' },
  camara: { label: 'Cámara IA', icon: 'camera' },
  manual: { label: 'Simulación', icon: 'hand' },
};

/** Detalle del cajón: número, estado, desde cuándo y qué lo detectó. */
export function SpotSheet({ space, now, simulating, onClose, onToggle }: Props) {
  // Guarda el último cajón para que la hoja no se vacíe mientras baja al cerrarse
  const [lastSpace, setLastSpace] = useState(space);
  if (space && space !== lastSpace) setLastSpace(space);
  const shown = space ?? lastSpace;

  return (
    <BottomSheet visible={!!space} onClose={onClose}>
      {shown ? <SheetContent space={shown} now={now} simulating={simulating} onToggle={onToggle} /> : null}
    </BottomSheet>
  );
}

function SheetContent({ space, now, simulating, onToggle }: Omit<Props, 'space' | 'onClose'> & { space: ParkingSpace }) {
  const theme = useTheme();
  const { status } = space;
  const { fill, on } = spotColors(status, theme);
  const sector = SECTORS.find((s) => s.id === space.sector);

  return (
    <>
      <View style={styles.header}>
        <View style={styles.flex}>
          <ThemedText variant="title">Cajón {space.id}</ThemedText>
          <ThemedText variant="caption" color="inkMuted">
            {sector?.name} · {sector?.area}
          </ThemedText>
        </View>
        <View
          style={[
            styles.pill,
            status === 'sinSenal'
              ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.spotOffline }
              : { backgroundColor: fill },
          ]}>
          <ThemedText variant="label" style={{ color: status === 'sinSenal' ? theme.ink : on }}>
            {STATUS_LABEL[status]}
          </ThemedText>
        </View>
      </View>

      <View style={[styles.details, { backgroundColor: theme.surface100 }]}>
        {space.occupied && space.since !== undefined ? (
          <>
            <Row label="Ocupado desde" value={formatTime(space.since)} />
            <Row label="Tiempo" value={formatDuration(now - space.since)} />
          </>
        ) : null}
        {space.occupied && space.detectedBy.length ? (
          <View style={styles.row}>
            <ThemedText color="inkMuted">Detectado por</ThemedText>
            <View style={styles.sources}>
              {space.detectedBy.map((s) => (
                <View key={s} style={[styles.source, { backgroundColor: theme.surface200 }]}>
                  <Icon name={SOURCE_LABEL[s].icon} size={14} color={theme.accent} />
                  <ThemedText variant="caption">{SOURCE_LABEL[s].label}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        ) : null}
        {space.sensor !== undefined ? (
          <View style={styles.sensor}>
            <Row label="Sensor" value={`Piezo ${space.sensor + 1}`} />
            {space.reading !== undefined ? <SensorBar value={space.reading} active={space.occupied} /> : null}
          </View>
        ) : null}
      </View>

      {status === 'libre' ? <ThemedText color="inkMuted">¡Está libre! Puedes estacionarte aquí.</ThemedText> : null}
      {space.reservedFor ? (
        <ThemedText color="inkMuted">
          {space.reservedFor === 'discapacidad'
            ? 'Reservado para personas con discapacidad.'
            : 'Cajón preferente, reservado por el establecimiento.'}
        </ThemedText>
      ) : null}
      {status === 'sinSenal' ? (
        <ThemedText color="inkMuted">Este cajón no está enviando datos. Revisa su sensor o la conexión del ESP32.</ThemedText>
      ) : null}

      {simulating ? (
        <View style={styles.actions}>
          <Button
            variant="secondary"
            icon="hand"
            title={space.occupied ? 'Simular que se libera' : 'Simular que llega un auto'}
            onPress={() => onToggle(space.id)}
          />
          <ThemedText variant="caption" color="inkMuted" align="center">
            Modo simulación. Con el ESP32 conectado, esto lo decide el sensor.
          </ThemedText>
        </View>
      ) : null}
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <ThemedText color="inkMuted">{label}</ThemedText>
      <ThemedText variant="subtitle" style={styles.tabular}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: Space[3] },
  pill: { borderRadius: Radius.pill, paddingHorizontal: Space[3], paddingVertical: Space[1] + 2 },
  details: { borderRadius: Radius.md, padding: Space[4], gap: Space[3] },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Space[3] },
  sources: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: Space[1] },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space[1],
    borderRadius: Radius.pill,
    paddingHorizontal: Space[2],
    paddingVertical: 2,
  },
  sensor: { gap: Space[2] },
  tabular: { fontVariant: ['tabular-nums'] },
  actions: { gap: Space[3] },
});
