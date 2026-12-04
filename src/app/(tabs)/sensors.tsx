import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { StatusDot, useDetectionStatus } from '@/components/ui/live-badge';
import { Screen } from '@/components/ui/screen';
import { SensorBar } from '@/components/ui/sensor-bar';
import { TextField } from '@/components/ui/text-field';
import { Radius, Space, Type, type ThemeColor } from '@/constants/theme';
import { SOURCE_KINDS, useParking, type ConnectionState } from '@/context/parking';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { formatAgo } from '@/lib/format';
import type { SensorSettings } from '@/lib/parking-store';
import { DEFAULT_PATH, normalizeUrl, type SourceKind } from '@/lib/sensors';

const SOURCE_INFO: Record<SourceKind, { title: string; detail: string; icon: IconName; placeholder: string }> = {
  piezo: {
    title: 'Sensores de peso',
    detail: 'ESP32 con 6 piezos, uno por cajón',
    icon: 'chip',
    placeholder: '192.168.1.50',
  },
  camara: {
    title: 'Cámara con IA',
    detail: 'Detección por visión en tiempo real',
    icon: 'camera',
    placeholder: '192.168.1.60:8000',
  },
};

const STATE_TEXT: Record<ConnectionState, { text: string; tint: ThemeColor }> = {
  apagado: { text: 'Apagado', tint: 'spotOffline' },
  conectando: { text: 'Conectando…', tint: 'spotOvertime' },
  conectado: { text: 'Conectado', tint: 'mint' },
  error: { text: 'Sin conexión', tint: 'spotOccupied' },
};

export default function SensorsScreen() {
  const theme = useTheme();
  const { spaces, settings, updateSettings, connectionOf } = useParking();
  const overall = useDetectionStatus();
  const now = useNow(1000);
  const [drafts, setDrafts] = useState(() => ({
    piezo: settings.sources.piezo.url,
    camara: settings.sources.camara.url,
  }));

  const devices = settings.mode === 'dispositivos';
  const dirty = SOURCE_KINDS.some((k) => drafts[k].trim() !== settings.sources[k].url);
  const lastOk = Math.max(0, ...SOURCE_KINDS.map((k) => connectionOf(k).lastOk ?? 0));
  const device = SOURCE_KINDS.map((k) => connectionOf(k).device).find(Boolean);
  const sensed = spaces.filter((s) => s.sensor !== undefined).sort((a, b) => (a.sensor ?? 0) - (b.sensor ?? 0));

  const setSource = (kind: SourceKind, change: Partial<SensorSettings['sources'][SourceKind]>) =>
    updateSettings({ ...settings, sources: { ...settings.sources, [kind]: { ...settings.sources[kind], ...change } } });

  const save = () =>
    updateSettings({
      ...settings,
      sources: {
        piezo: { ...settings.sources.piezo, url: drafts.piezo.trim() },
        camara: { ...settings.sources.camara, url: drafts.camara.trim() },
      },
    });

  const heroText = !devices
    ? { title: 'Modo simulación', body: 'Los cajones se marcan a mano desde el mapa. Ideal para probar sin la maqueta.' }
    : overall.label === 'En vivo'
      ? { title: `Conectado${device ? ` a ${device}` : ''}`, body: `Última lectura ${formatAgo(now - lastOk)}` }
      : overall.label === 'Conectando…'
        ? { title: 'Buscando dispositivos…', body: 'Esperando la primera respuesta.' }
        : overall.label === 'Sin fuentes'
          ? { title: 'Sin fuentes activas', body: 'Escribe la IP del ESP32 y toca “Guardar y conectar”.' }
          : { title: 'Sin conexión', body: 'Revisa la IP y que el teléfono esté en la misma red Wi-Fi que el ESP32.' };

  return (
    <Screen eyebrow="Detección" title="Sensores">
      <View style={[styles.hero, { backgroundColor: theme.asphalt }]}>
        <View style={[styles.heroIcon, { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
          <Icon name={devices ? 'sensor' : 'hand'} size={26} color={theme.inkOnDark} />
        </View>
        <View style={styles.flex}>
          <View style={styles.inline}>
            <StatusDot tint={overall.tint} pulse={overall.pulse} />
            <Text style={[Type.caption, { color: theme.inkOnDark, opacity: 0.85, letterSpacing: 0.6 }]}>{overall.label.toUpperCase()}</Text>
          </View>
          <Text style={[Type.subtitle, { color: theme.inkOnDark }]}>{heroText.title}</Text>
          <Text style={[Type.caption, { color: theme.inkOnDark, opacity: 0.75 }]}>{heroText.body}</Text>
        </View>
      </View>

      <View style={[styles.segment, { backgroundColor: theme.surface300 }]} accessibilityRole="tablist">
        {(['simulacion', 'dispositivos'] as const).map((mode) => {
          const active = settings.mode === mode;
          return (
            <Pressable
              key={mode}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => updateSettings({ ...settings, mode })}
              style={[styles.segmentItem, active && { backgroundColor: theme.surface200 }]}>
              <Text style={[Type.label, { color: active ? theme.accent : theme.inkMuted }]}>
                {mode === 'simulacion' ? 'Simulación' : 'Dispositivos'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {devices ? (
        <View style={styles.section}>
          {SOURCE_KINDS.map((kind) => {
            const info = SOURCE_INFO[kind];
            const source = settings.sources[kind];
            const conn = connectionOf(kind);
            const st = STATE_TEXT[conn.state];
            return (
              <Card key={kind}>
                <View style={styles.inline}>
                  <View style={[styles.sourceIcon, { backgroundColor: theme.brandSoft }]}>
                    <Icon name={info.icon} size={20} color={theme.accent} />
                  </View>
                  <View style={styles.flex}>
                    <ThemedText variant="subtitle">{info.title}</ThemedText>
                    <ThemedText variant="caption" color="inkMuted">
                      {info.detail}
                    </ThemedText>
                  </View>
                  <Switch
                    accessibilityLabel={`Usar ${info.title}`}
                    value={source.enabled}
                    onValueChange={(enabled) => setSource(kind, { enabled })}
                    trackColor={{ true: theme.brand, false: theme.surface300 }}
                    thumbColor={theme.surface200}
                  />
                </View>
                {source.enabled ? (
                  <>
                    <TextField
                      value={drafts[kind]}
                      onChangeText={(url) => setDrafts((d) => ({ ...d, [kind]: url }))}
                      placeholder={`IP, p. ej. ${info.placeholder}`}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType={Platform.OS === 'android' ? 'url' : 'default'}
                      onSubmitEditing={save}
                    />
                    <View style={styles.inline}>
                      <StatusDot tint={st.tint} pulse={conn.state === 'conectado'} size={8} />
                      <ThemedText variant="caption" color="inkMuted" style={styles.flex} numberOfLines={2}>
                        {conn.state === 'error' ? `${st.text}: ${conn.error}` : st.text}
                        {source.url ? ` · ${normalizeUrl(source.url)}` : ''}
                      </ThemedText>
                    </View>
                  </>
                ) : null}
              </Card>
            );
          })}
          <Button title="Guardar y conectar" icon="wifi" onPress={save} disabled={!dirty} />
        </View>
      ) : null}

      <View style={styles.section}>
        <ThemedText variant="subtitle">Lecturas en vivo</ThemedText>
        <Card style={styles.readings}>
          {sensed.map((space, i) => (
            <View key={space.id} style={[styles.reading, i > 0 && { borderTopWidth: 1, borderTopColor: theme.line }]}>
              <View style={styles.inline}>
                <ThemedText variant="label" style={styles.flex}>
                  Piezo {(space.sensor ?? 0) + 1} · {space.id}
                </ThemedText>
                <StatePill status={space.status} />
              </View>
              {space.status === 'sinSenal' ? (
                <ThemedText variant="caption" color="inkMuted">
                  Sin datos
                </ThemedText>
              ) : (
                <SensorBar value={space.reading ?? (space.occupied ? 4095 : 0)} active={space.occupied} />
              )}
            </View>
          ))}
        </Card>
        {!devices ? (
          <ThemedText variant="caption" color="inkMuted" align="center">
            En simulación las barras solo muestran lleno o vacío. Con el ESP32 verás la lectura real.
          </ThemedText>
        ) : null}
      </View>

      <Card>
        <View style={styles.inline}>
          <Icon name="info" size={20} color={theme.accent} />
          <ThemedText variant="subtitle">Cómo conectar el ESP32</ThemedText>
        </View>
        <Step n={1} text="Carga el sketch de hardware/esp32-piezos con tu red Wi-Fi." />
        <Step n={2} text="Abre el Monitor Serie (115200) y copia la IP que muestra." />
        <Step n={3} text="Elige “Dispositivos”, pega la IP y toca “Guardar y conectar”." />
        <ThemedText variant="caption" color="inkMuted">
          La app pide {DEFAULT_PATH} cada segundo. La cámara con IA puede responder el mismo JSON:
        </ThemedText>
        <View style={[styles.code, { backgroundColor: theme.asphalt }]}>
          <Text style={[styles.codeText, { color: theme.inkOnDark }]}>
            {'{ "cajones": [\n  { "id": "A-01", "ocupado": true }\n] }'}
          </Text>
        </View>
      </Card>
    </Screen>
  );
}

function StatePill({ status }: { status: string }) {
  const theme = useTheme();
  const map: Record<string, { text: string; color: string }> = {
    libre: { text: 'Libre', color: theme.spotFree },
    reservado: { text: 'Libre', color: theme.spotFree },
    ocupado: { text: 'Ocupado', color: theme.spotOccupied },
    sinSenal: { text: 'Sin señal', color: theme.spotOffline },
  };
  const { text, color } = map[status] ?? map.libre;
  return (
    <View style={styles.inline}>
      <View style={[styles.miniDot, { backgroundColor: color }]} />
      <ThemedText variant="caption" color="inkMuted">
        {text}
      </ThemedText>
    </View>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.step}>
      <View style={[styles.stepNumber, { backgroundColor: theme.brandSoft }]}>
        <Text style={[Type.caption, { color: theme.accent }]}>{n}</Text>
      </View>
      <ThemedText style={styles.flex}>{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Space[2] },
  hero: { borderRadius: Radius.md, padding: Space[4], flexDirection: 'row', alignItems: 'center', gap: Space[4] },
  heroIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', borderRadius: Radius.pill, padding: Space[1] },
  segmentItem: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, borderRadius: Radius.pill },
  section: { gap: Space[3] },
  sourceIcon: { width: 40, height: 40, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  readings: { gap: 0, paddingVertical: Space[1] },
  reading: { gap: Space[2], paddingVertical: Space[3] },
  miniDot: { width: 8, height: 8, borderRadius: 4 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: Space[3] },
  stepNumber: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  code: { borderRadius: Radius.sm, padding: Space[3] },
  codeText: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), fontSize: 12, lineHeight: 18 },
});
