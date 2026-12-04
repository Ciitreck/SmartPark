import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Radius, Space, Type, type ThemeColor } from '@/constants/theme';
import { SOURCE_KINDS, useParking, type ConnectionState } from '@/context/parking';
import { useTheme } from '@/hooks/use-theme';

type Overall = { label: string; tint: ThemeColor; pulse: boolean };

/** Resumen de la detección: "En vivo", "Simulación", "Sin conexión"… */
export function useDetectionStatus(): Overall {
  const { settings, connectionOf } = useParking();
  if (settings.mode === 'simulacion') return { label: 'Simulación', tint: 'sky', pulse: false };
  const states: ConnectionState[] = SOURCE_KINDS.map((k) => connectionOf(k).state);
  if (states.includes('conectado')) return { label: 'En vivo', tint: 'mint', pulse: true };
  if (states.includes('conectando')) return { label: 'Conectando…', tint: 'spotOvertime', pulse: true };
  if (states.includes('error')) return { label: 'Sin conexión', tint: 'spotOccupied', pulse: false };
  return { label: 'Sin fuentes', tint: 'spotOffline', pulse: false };
}

/** Punto de color; late suave cuando hay datos en vivo. */
export function StatusDot({ tint, pulse, size = 10 }: { tint: ThemeColor; pulse: boolean; size?: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const halo = useSharedValue(0);

  useEffect(() => {
    if (pulse && !reduceMotion) halo.set(withRepeat(withTiming(1, { duration: 1400 }), -1, false));
    else halo.set(0);
  }, [pulse, reduceMotion, halo]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: pulse ? 0.55 * (1 - halo.get()) : 0,
    transform: [{ scale: 1 + halo.get() * 1.4 }],
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { borderRadius: size / 2, backgroundColor: theme[tint] }, haloStyle]}
      />
      <View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, backgroundColor: theme[tint] }]} />
    </View>
  );
}

export function LiveBadge() {
  const theme = useTheme();
  const { label, tint, pulse } = useDetectionStatus();
  return (
    <View
      accessibilityLabel={`Detección: ${label}`}
      style={[styles.badge, { backgroundColor: theme.surface200 }]}>
      <StatusDot tint={tint} pulse={pulse} size={8} />
      <Text style={[Type.caption, { color: theme.ink }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space[2],
    borderRadius: Radius.pill,
    paddingHorizontal: Space[3],
    paddingVertical: Space[1] + 2,
  },
});
