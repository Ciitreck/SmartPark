import { StyleSheet, View } from 'react-native';

import { SOURCE_LABEL } from '@/components/spot-sheet';
import { ThemedText } from '@/components/themed-text';
import { AvailabilityCard, OccupancyBar } from '@/components/ui/availability-card';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { StatusDot } from '@/components/ui/live-badge';
import { Screen } from '@/components/ui/screen';
import { FACILITY, SECTORS } from '@/constants/parking-layout';
import { Space, type ThemeColor } from '@/constants/theme';
import { SOURCE_KINDS, useParking, type ConnectionState } from '@/context/parking';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { formatAgo, formatDuration, formatTime } from '@/lib/format';

const CONN: Record<ConnectionState, { text: string; tint: ThemeColor }> = {
  apagado: { text: 'Apagado', tint: 'spotOffline' },
  conectando: { text: 'Conectando…', tint: 'spotOvertime' },
  conectado: { text: 'En vivo', tint: 'mint' },
  error: { text: 'Sin conexión', tint: 'spotOccupied' },
};

/** Panel del establecimiento: ocupación, rotación del día y estado de la detección. */
export default function PanelScreen() {
  const theme = useTheme();
  const { spaces, history, settings, connectionOf } = useParking();
  const now = useNow(5_000);

  const online = spaces.filter((s) => s.status !== 'sinSenal');
  const occupied = online.filter((s) => s.occupied);
  const free = spaces.filter((s) => s.status === 'libre').length;
  const offline = spaces.length - online.length;

  const startOfDay = new Date(now).setHours(0, 0, 0, 0);
  const today = history.filter((h) => h.end >= startOfDay);
  const arrivalsToday =
    history.filter((h) => h.start >= startOfDay).length + occupied.filter((s) => (s.since ?? 0) >= startOfDay).length;

  const durations = [
    ...today.map((h) => h.end - h.start),
    ...occupied.map((s) => now - (s.since ?? now)),
  ];
  const avgStay = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;

  // Actividad: llegadas y salidas más recientes
  const activity = [
    ...history.flatMap((h) => [
      { spotId: h.spotId, at: h.end, kind: 'salida' as const },
      { spotId: h.spotId, at: h.start, kind: 'llegada' as const },
    ]),
    ...occupied.flatMap((s) => (s.since ? [{ spotId: s.id, at: s.since, kind: 'llegada' as const }] : [])),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 6);

  return (
    <Screen eyebrow={FACILITY.name} title="Panel del estacionamiento">
      <Card>
        <View style={styles.between}>
          <ThemedText variant="subtitle">Ocupación ahora</ThemedText>
          <ThemedText variant="label" style={styles.tabular}>
            {online.length ? Math.round((occupied.length / online.length) * 100) : 0}%
          </ThemedText>
        </View>
        <OccupancyBar value={online.length ? occupied.length / online.length : 0} />
        <ThemedText variant="caption" color="inkMuted">
          {occupied.length} ocupados · {free} libres · {spaces.length} cajones en total
        </ThemedText>
      </Card>

      <View style={styles.grid}>
        <Stat icon="car" label="Autos dentro" value={`${occupied.length}`} hint={`de ${spaces.length} cajones`} />
        <Stat icon="clock" label="Estancia promedio" value={formatDuration(avgStay)} hint="hoy" />
        <Stat icon="enter" label="Llegadas hoy" value={`${arrivalsToday}`} hint={`${today.length} salidas`} />
        <Stat
          icon="offline"
          label="Sin señal"
          value={`${offline} ${offline === 1 ? 'cajón' : 'cajones'}`}
          hint={offline ? 'Revisa sus sensores' : 'Todo en orden'}
          tint={offline ? 'spotOccupied' : 'spotOffline'}
        />
      </View>

      <View style={styles.section}>
        <ThemedText variant="subtitle">Detección</ThemedText>
        <Card style={styles.list}>
          {settings.mode === 'simulacion' ? (
            <SourceRow icon="hand" title="Simulación" detail="Los cajones se marcan a mano" state={{ text: 'Activa', tint: 'sky' }} />
          ) : (
            SOURCE_KINDS.map((kind) => {
              const conn = connectionOf(kind);
              return (
                <SourceRow
                  key={kind}
                  icon={SOURCE_LABEL[kind].icon}
                  title={SOURCE_LABEL[kind].label}
                  detail={conn.lastOk ? `${conn.device ?? 'Dispositivo'} · ${formatAgo(now - conn.lastOk)}` : conn.error ?? 'Sin datos todavía'}
                  state={CONN[conn.state]}
                />
              );
            })
          )}
        </Card>
      </View>

      {SECTORS.length > 1 ? (
        <View style={styles.section}>
          <ThemedText variant="subtitle">Por sector</ThemedText>
          {SECTORS.map((sector) => {
            const inSector = spaces.filter((s) => s.sector === sector.id);
            return (
              <AvailabilityCard
                key={sector.id}
                title={sector.name}
                subtitle={sector.area}
                free={inSector.filter((s) => s.status === 'libre').length}
                total={inSector.length}
              />
            );
          })}
        </View>
      ) : null}

      <View style={styles.section}>
        <ThemedText variant="subtitle">Actividad reciente</ThemedText>
        <Card style={styles.list}>
          {activity.length ? (
            activity.map((a, i) => (
              <View key={`${a.spotId}-${a.at}-${a.kind}`} style={[styles.activity, i > 0 && { borderTopWidth: 1, borderTopColor: theme.line }]}>
                <Icon
                  name={a.kind === 'llegada' ? 'enter' : 'exit'}
                  size={20}
                  color={a.kind === 'llegada' ? theme.spotOccupied : theme.spotFree}
                />
                <ThemedText style={styles.flex}>
                  {a.kind === 'llegada' ? 'Se ocupó' : 'Se liberó'} <ThemedText variant="label">{a.spotId}</ThemedText>
                </ThemedText>
                <ThemedText variant="caption" color="inkMuted" style={styles.tabular}>
                  {formatTime(a.at)}
                </ThemedText>
              </View>
            ))
          ) : (
            <ThemedText color="inkMuted" style={styles.activity}>
              Aún no hay movimientos.
            </ThemedText>
          )}
        </Card>
      </View>
    </Screen>
  );
}

function SourceRow({
  icon,
  title,
  detail,
  state,
}: {
  icon: IconName;
  title: string;
  detail: string;
  state: { text: string; tint: ThemeColor };
}) {
  const theme = useTheme();
  return (
    <View style={styles.activity}>
      <Icon name={icon} size={20} color={theme.accent} />
      <View style={styles.flex}>
        <ThemedText variant="label">{title}</ThemedText>
        <ThemedText variant="caption" color="inkMuted" numberOfLines={1}>
          {detail}
        </ThemedText>
      </View>
      <View style={styles.inline}>
        <StatusDot tint={state.tint} pulse={state.text === 'En vivo'} size={8} />
        <ThemedText variant="caption">{state.text}</ThemedText>
      </View>
    </View>
  );
}

function Stat({
  icon,
  label,
  value,
  hint,
  tint = 'accent',
}: {
  icon: IconName;
  label: string;
  value: string;
  hint?: string;
  tint?: ThemeColor;
}) {
  const theme = useTheme();
  return (
    <Card style={styles.stat}>
      <Icon name={icon} size={20} color={theme[tint]} />
      <ThemedText variant="caption" color="inkMuted">
        {label}
      </ThemedText>
      <ThemedText variant="subtitle" style={styles.tabular} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </ThemedText>
      {hint ? (
        <ThemedText variant="caption" color="inkMuted" numberOfLines={1}>
          {hint}
        </ThemedText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Space[2] },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space[3] },
  stat: { flexBasis: '45%', flexGrow: 1, gap: Space[1] },
  section: { gap: Space[3] },
  list: { gap: 0, paddingVertical: Space[1] },
  activity: { flexDirection: 'row', alignItems: 'center', gap: Space[3], paddingVertical: Space[3] },
});
