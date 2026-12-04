import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import ParkingMap from '@/components/parking-map';
import { SpotSheet } from '@/components/spot-sheet';
import { ThemedText } from '@/components/themed-text';
import { AvailabilityCard } from '@/components/ui/availability-card';
import { Card } from '@/components/ui/card';
import { CarMascot } from '@/components/ui/car-mascot';
import { Icon } from '@/components/ui/icon';
import { LiveBadge } from '@/components/ui/live-badge';
import { Screen } from '@/components/ui/screen';
import { SectorChip } from '@/components/ui/sector-chip';
import { FACILITY, SECTORS } from '@/constants/parking-layout';
import { Radius, Space } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useParking } from '@/context/parking';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';

export default function PlacesScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const { spaces, settings, toggleSpot } = useParking();
  const now = useNow(15_000);

  const freeIn = (sectorId: string) => spaces.filter((s) => s.sector === sectorId && s.status === 'libre').length;

  // Al abrir, muestra el sector con más lugares libres
  const [sectorId, setSectorId] = useState(() =>
    SECTORS.reduce((best, s) => (freeIn(s.id) > freeIn(best.id) ? s : best), SECTORS[0]).id
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const sector = SECTORS.find((s) => s.id === sectorId) ?? SECTORS[0];
  const sectorSpaces = spaces.filter((s) => s.sector === sector.id);
  const free = freeIn(sector.id);
  const totalFree = spaces.filter((s) => s.status === 'libre').length;
  const offline = spaces.filter((s) => s.status === 'sinSenal').length;
  const selected = spaces.find((s) => s.id === selectedId) ?? null;
  const simulating = settings.mode === 'simulacion';

  const title =
    offline === spaces.length
      ? 'Esperando a los sensores…'
      : free > 0
        ? `¡Hay ${free} ${free === 1 ? 'lugar libre' : 'lugares libres'} en ${sector.name}!`
        : `${sector.name} está lleno`;

  return (
    <Screen eyebrow={`Hola, ${user?.name.split(' ')[0] ?? ''} · ${FACILITY.name}`} title={title} accessory={<LiveBadge />}>
      {SECTORS.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="tablist">
          {SECTORS.map((s) => (
            <SectorChip key={s.id} label={s.id} free={freeIn(s.id)} active={s.id === sector.id} onPress={() => setSectorId(s.id)} />
          ))}
        </ScrollView>
      ) : null}

      <AvailabilityCard
        title={sector.name}
        subtitle={`${sector.area} · ${totalFree} libres en todo el estacionamiento`}
        free={free}
        total={sectorSpaces.length}
      />

      {offline > 0 ? (
        <Pressable onPress={() => router.navigate('/sensors')} accessibilityRole="button">
          <View style={[styles.banner, { backgroundColor: theme.surface300 }]}>
            <Icon name="offline" size={20} color={theme.spotOffline} />
            <ThemedText variant="label" style={styles.flex}>
              {offline === spaces.length
                ? 'Sin datos de los sensores. Revisa la conexión.'
                : `${offline} ${offline === 1 ? 'cajón sin señal' : 'cajones sin señal'}`}
            </ThemedText>
            <Icon name="chevronRight" size={20} color={theme.inkMuted} />
          </View>
        </Pressable>
      ) : null}

      {totalFree === 0 && offline < spaces.length ? (
        <Card style={styles.empty}>
          <CarMascot tone="sky" width={120} sad />
          <ThemedText variant="subtitle" align="center">
            No hay lugares por ahora
          </ThemedText>
          <ThemedText color="inkMuted" align="center">
            En cuanto un sensor detecte que se libera uno, lo verás aquí.
          </ThemedText>
        </Card>
      ) : null}

      <ParkingMap spaces={sectorSpaces} columns={sector.columns} selectedId={selectedId} onSelect={setSelectedId} />

      {simulating ? (
        <View style={[styles.banner, { backgroundColor: theme.brandSoft }]}>
          <Icon name="hand" size={20} color={theme.accent} />
          <ThemedText variant="caption" style={styles.flex}>
            Modo simulación: toca un cajón para simular que llega o se va un auto. Conecta el ESP32 en la pestaña Sensores.
          </ThemedText>
        </View>
      ) : null}

      <SpotSheet
        space={selected}
        now={now}
        simulating={simulating}
        onClose={() => setSelectedId(null)}
        onToggle={toggleSpot}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { gap: Space[2] },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space[3],
    borderRadius: Radius.md,
    paddingHorizontal: Space[4],
    paddingVertical: Space[3],
  },
  empty: { alignItems: 'center', paddingVertical: Space[6] },
});
