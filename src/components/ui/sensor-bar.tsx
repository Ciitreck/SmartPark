import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Radius, Space } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { READING_MAX } from '@/lib/sensors';

/** Barra de la lectura cruda del piezo (0–4095). Roja si el cajón está ocupado. */
export function SensorBar({ value, active }: { value: number; active: boolean }) {
  const theme = useTheme();
  const ratio = Math.max(0, Math.min(1, value / READING_MAX));
  const fill = useAnimatedStyle(() => ({ width: withTiming(`${Math.max(2, Math.round(ratio * 100))}%`, { duration: 250 }) }));

  return (
    <View style={styles.wrap}>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Lectura del sensor"
        accessibilityValue={{ min: 0, max: READING_MAX, now: value }}
        style={[styles.track, { backgroundColor: theme.surface300 }]}>
        <Animated.View style={[styles.fill, { backgroundColor: active ? theme.spotOccupied : theme.spotFree }, fill]} />
      </View>
      <ThemedText variant="caption" color="inkMuted" style={styles.value}>
        {Math.round(value)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: Space[2] },
  track: { flex: 1, height: 6, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
  value: { width: 36, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
