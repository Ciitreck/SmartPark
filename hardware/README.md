# Hardware de SmartPark

La app sabe qué cajones están ocupados preguntándole a uno o más **detectores** por Wi-Fi.
Hoy el detector es un ESP32 con 6 piezos (la maqueta); después se puede sumar una cámara con IA.
Los dos hablan el mismo JSON, así que la app no cambia.

```
 piezo 1..6 ──► ESP32 ──Wi-Fi──► GET /api/cajones ◄── app SmartPark (cada 1 s)
 cámara IA ─────────────────────► GET /api/cajones ◄──┘   (opcional, se suma)
```

Un cajón se marca **ocupado** si *cualquier* detector activo lo ve ocupado; si ninguno lo reporta, queda **Sin señal**.

## 1. Cargar el ESP32

1. Abre `esp32-piezos/esp32-piezos.ino` en Arduino IDE (placa **ESP32 Dev Module**).
2. Cambia `WIFI_SSID` y `WIFI_PASS`. El teléfono debe estar en **la misma red**.
3. Súbelo y abre el Monitor Serie a **115200**: verás `Escribe esta IP en la app: 192.168.x.x`.
4. En la app: pestaña **Sensores → Dispositivos**, pega la IP y toca **Guardar y conectar**.

### Probar sin los piezos

Mientras resuelves la alimentación/cableado:

- En el Monitor Serie escribe `1`…`6` + Enter para ocupar/liberar ese cajón.
- O abre `http://<IP>/` en el navegador y toca "alternar".
- Pon `CONECTADO[i] = false` en los piezos que no estén cableados: la app los mostrará como *Sin señal*.

## 2. Conectar los piezos

| Piezo | Cajón | GPIO (ADC1) |
|------:|:-----:|:-----------:|
| 1 | A-01 | 36 (VP) |
| 2 | A-02 | 39 (VN) |
| 3 | A-03 | 34 |
| 4 | A-04 | 35 |
| 5 | A-05 | 32 |
| 6 | A-06 | 33 |

Usa solo pines **ADC1** (32–39): los ADC2 no funcionan con el Wi-Fi encendido.

Por cada piezo:

- **Resistencia de 1 MΩ en paralelo** con el piezo (descarga el pico; sin ella la lectura se queda "pegada").
- **Protección**: un piezo puede dar decenas de volts al golpearlo. Pon un **diodo zener de 3.3 V** (o dos diodos a 3.3 V y GND) y una resistencia de ~1 kΩ en serie hacia el GPIO.
- El piezo **no necesita alimentación**: genera su propio voltaje. Lo que sí debe compartir es la **GND** con el ESP32.

### Piezo vs. peso fijo (importante)

Un piezo detecta **cambios** de fuerza, no peso constante: da un pico cuando el auto llega y luego vuelve a 0 aunque el auto siga encima. Por eso el sketch trae dos modos:

- `MODO_PULSO` (por defecto): cada pico fuerte **alterna** libre ↔ ocupado. Funciona en la maqueta, pero si un pico se pierde el cajón queda al revés (se corrige con `1`…`6` o `/api/probar`).
  - Con el piezo directo a GND solo se ve bien el pico de llegada. Si lo **polarizas a la mitad** (divisor de 2 × 100 kΩ entre 3.3 V y GND) y pones `CENTRO[i] = 2048`, también se ve el pico de salida.
- `MODO_NIVEL`: para sensores que **mantienen** la lectura con el peso encima (FSR / sensor de fuerza resistivo, o celda de carga + HX711). Es lo más confiable para producción; solo cambias `MODO` y los pines.

Ajusta `UMBRAL[i]` mirando **Sensores → Lecturas en vivo** en la app.

## 3. Formato que espera la app

`GET /api/cajones` (debe responder en menos de 2.5 s):

```json
{
  "dispositivo": "esp32-smartpark",
  "fuente": "piezo",
  "cajones": [
    { "id": "A-01", "ocupado": true,  "lectura": 1830, "ok": true },
    { "id": "A-02", "ocupado": false, "lectura": 12,   "ok": true }
  ]
}
```

- `id`: el número del cajón, igual que en `src/constants/parking-layout.ts`.
- `lectura` (opcional): valor crudo, solo para la gráfica.
- `ok` (opcional): `false` → ese cajón se muestra *Sin señal*.

Forma corta (por índice de sensor), útil si no quieres armar ids:

```json
{ "sensores": [1, 0, 0, 1, 0, 0], "lecturas": [1830, 12, 40, 2200, 5, 9] }
```

### Cámara con IA

Cualquier programa (Python + YOLO, etc.) que sirva ese mismo JSON en una URL funciona. Actívalo en **Sensores → Cámara con IA** y escribe su `IP:puerto`. Ejemplo mínimo con Flask:

```python
from flask import Flask, jsonify
app = Flask(__name__)
ocupados = {"A-01": False, "A-02": True}   # lo actualiza tu modelo

@app.get("/api/cajones")
def cajones():
    r = jsonify(dispositivo="camara-ia", fuente="camara",
                cajones=[{"id": k, "ocupado": v} for k, v in ocupados.items()])
    r.headers["Access-Control-Allow-Origin"] = "*"
    return r

app.run(host="0.0.0.0", port=8000)
```

## 4. Agregar más cajones

1. En `src/constants/parking-layout.ts` agrega el cajón (o un sector nuevo) con su `sensor`.
2. En el sketch agrega su pin en `PINES` y su id en `CAJONES`, y sube `NUM`.

## Notas

- Android bloquea `http://` por defecto; la app ya trae `usesCleartextTraffic` activado (necesita un build nuevo del APK).
- En la versión web, el ESP32 responde con `Access-Control-Allow-Origin: *` para que el navegador lo deje leer.
- `smartpark.local` (mDNS) funciona en computadoras, pero en Android es más seguro usar la IP.
