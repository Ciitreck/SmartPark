<div align="center">

<img src="docs/brand/logo.png" alt="Logo de SmartPark" width="128" />

# smart**Park**

**Encuentra lugar sin dar vueltas.**
App Android para estacionamientos privados (universidades, empresas) que muestra en tiempo real qué cajones están libres, según sensores de peso con ESP32 y, después, una cámara con IA.

<br />

![Android](https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![Expo](https://img.shields.io/badge/Expo_SDK_58-000020?style=for-the-badge&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase_Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)

![Estado](https://img.shields.io/badge/estado-en%20desarrollo-2A5BF0?style=flat-square)
![Versión](https://img.shields.io/badge/versi%C3%B3n-0.2.0-2ED47A?style=flat-square)
![Plataforma](https://img.shields.io/badge/plataforma-Android%20%7C%20Web-0B1230?style=flat-square)

<br />
<br />

<a href="https://github.com/Ciitreck/SmartPark/releases/latest">
  <img src="https://img.shields.io/badge/⬇️_Descargar_APK-Android-2A5BF0?style=for-the-badge&logo=android&logoColor=white" alt="Descargar APK" height="44" />
</a>

<sub>Descarga el archivo <code>.apk</code> de la última versión e instálalo en tu teléfono Android.</sub>

<br />
<br />

<img src="docs/screenshots/login.png" alt="Inicio de sesión" width="200" />&nbsp;&nbsp;
<img src="docs/screenshots/lugares.png" alt="Lugares por sector" width="200" />&nbsp;&nbsp;
<img src="docs/screenshots/panel.png" alt="Panel del estacionamiento" width="200" />

</div>

---

## 📋 Tabla de contenido

- [¿Qué es SmartPark?](#-qué-es-smartpark)
- [Capturas](#-capturas)
- [Funciones](#-funciones)
- [Estados de un cajón](#-estados-de-un-cajón)
- [Sensores (ESP32)](#-sensores-esp32)
- [Diseño](#-diseño)
- [Tecnologías](#️-tecnologías)
- [Cómo funciona](#-cómo-funciona)
- [Empezar](#-empezar)
- [Generar el APK](#-generar-el-apk)
- [Estructura del proyecto](#-estructura-del-proyecto)
- [Scripts](#-scripts)
- [Hoja de ruta](#️-hoja-de-ruta)

---

## 🚗 ¿Qué es SmartPark?

**SmartPark** es para estacionamientos **privados** de un establecimiento (una universidad, una empresa). Cada cajón tiene un sensor de peso (hoy, una maqueta con 6 piezos y un ESP32) y, más adelante, una cámara con IA vigila el estacionamiento. La app junta esas señales y muestra el mapa de cajones en vivo: de un vistazo sabes cuántos lugares quedan libres y dónde están. Para el establecimiento hay un panel con la ocupación, la rotación del día y los sensores que no responden. No hay cobros.

> 🎯 **Objetivo:** reducir el tiempo que se pierde buscando dónde estacionarse.

---

## 📸 Capturas

<div align="center">

| 🔐 Inicio de sesión | 🅿️ Lugares | 📊 Panel | 👤 Cuenta |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/login.png" alt="Inicio de sesión" width="180" /> | <img src="docs/screenshots/lugares.png" alt="Lugares por sector" width="180" /> | <img src="docs/screenshots/panel.png" alt="Panel del estacionamiento" width="180" /> | <img src="docs/screenshots/cuenta.png" alt="Mi cuenta" width="180" /> |
| Correo y contraseña con Firebase. | Mapa de cajones en vivo y leyenda de colores. | Ocupación, rotación y estado de la detección. | Tus datos y el establecimiento. |

> Las capturas son de la versión anterior; falta actualizarlas con la pestaña **Sensores**.

</div>

---

## ✨ Funciones

### Para quien se estaciona

| | Función | Detalle |
|:-:|---|---|
| 🔐 | **Cuenta propia** | Registro e inicio de sesión con correo y contraseña (Firebase). Mensajes de error claros y en español. |
| 🗺️ | **Mapa en vivo** | Los cajones cambian de color solos cuando un sensor detecta un auto. Un indicador dice si la app está *En vivo*, en *Simulación* o *Sin conexión*. |
| 📊 | **Disponibilidad al instante** | Tarjeta con "4 de 6 libres", barra de ocupación y total de libres. |
| 📋 | **Detalle del cajón** | Desde qué hora está ocupado, cuánto tiempo lleva, qué lo detectó (sensor de peso o cámara) y la lectura del piezo. |

### Para el establecimiento

| | Función | Detalle |
|:-:|---|---|
| 📈 | **Ocupación ahora** | Porcentaje de ocupación con ocupados, libres y total de cajones. |
| 🚗 | **Rotación del día** | Autos dentro, llegadas y salidas de hoy y estancia promedio. |
| 📡 | **Detección** | Estado de cada fuente (ESP32 con piezos, cámara IA) y cajones sin señal. |
| 🕑 | **Actividad reciente** | "Se ocupó A-03 · 14:05", "Se liberó A-02 · 14:10"… |

### Sensores

| | Función | Detalle |
|:-:|---|---|
| 🔌 | **Conectar el ESP32** | Pega la IP y la app le pregunta cada segundo. Ver [`hardware/`](hardware/README.md). |
| 🎥 | **Cámara con IA** | Segunda fuente opcional con el mismo formato JSON; se combina con los piezos. |
| 📶 | **Lecturas en vivo** | Barra con la lectura cruda de cada piezo para calibrar el umbral. |
| ✋ | **Modo simulación** | Para probar sin la maqueta: tocas un cajón y simulas que llega o se va un auto. |

### En toda la app

| | Función | Detalle |
|:-:|---|---|
| 🎨 | **Design system propio** | Colores, tipografías, espacios y componentes reutilizables. |
| 🌗 | **Modo claro y oscuro** | Sigue el tema del teléfono. |
| 🚙 | **Mascota y animaciones** | Carritos con cara, carros que entran al cajón y transiciones cortas sin rebote. |
| ⌨️ | **Teclado sin estorbar** | En Android la pantalla se desplaza al campo activo para que el teclado no lo tape. |
| 💾 | **Guarda todo** | Estado de los cajones, configuración de sensores y la actividad se conservan aunque cierres la app. |

---

## 🚦 Estados de un cajón

| Color | Estado | Qué significa |
|:-:|---|---|
| ![](https://img.shields.io/badge/-%20%20%20%20-2ED47A?style=flat-square) | **Libre** | Puedes estacionarte. |
| ![](https://img.shields.io/badge/-%20%20%20%20-D13A45?style=flat-square) | **Ocupado** | Un sensor (o la cámara) detecta un auto; muestra desde cuándo. |
| ![](https://img.shields.io/badge/-%20%20%20%20-4FC6EA?style=flat-square) | **Reservado** | Libre, pero para personas con discapacidad (♿) o preferente (⭐). |
| ![](https://img.shields.io/badge/-%20%20%20%20-77859F?style=flat-square) | **Sin señal** | Ninguna fuente reporta el cajón: ESP32 apagado o piezo sin conectar (borde punteado). |

---

## 🔌 Sensores (ESP32)

```
 piezo 1..6 ──► ESP32 ──Wi-Fi──► GET /api/cajones ◄── app (cada 1 s)
 cámara IA ─────────────────────► GET /api/cajones ◄──┘  (opcional)
```

1. Carga [`hardware/esp32-piezos/esp32-piezos.ino`](hardware/esp32-piezos/esp32-piezos.ino) con el nombre y contraseña de tu Wi-Fi.
2. Copia la IP que aparece en el Monitor Serie (115200).
3. En la app: **Sensores → Dispositivos**, pega la IP y toca **Guardar y conectar**.

¿Aún sin piezos cableados? Escribe `1`…`6` en el Monitor Serie para simular que llega/sale un auto.
El plano (qué piezo va a qué cajón) está en [`src/constants/parking-layout.ts`](src/constants/parking-layout.ts). Todo el detalle de cableado y del formato JSON está en [`hardware/README.md`](hardware/README.md).

---

## 🎨 Diseño

<div align="center">

<img src="docs/brand/logo.png" alt="Logo de SmartPark" width="96" />

</div>

El logo es un **pin de ubicación con la "P"** de estacionamiento y un **punto verde** que indica *lugar libre*.

| Color | Hex | Uso |
|:-:|---|---|
| ![](https://img.shields.io/badge/-%20%20%20%20-2A5BF0?style=flat-square) | `#2A5BF0` | Azul de marca: botones, logo y selección |
| ![](https://img.shields.io/badge/-%20%20%20%20-2ED47A?style=flat-square) | `#2ED47A` | Verde: cajones libres y disponibilidad |
| ![](https://img.shields.io/badge/-%20%20%20%20-4FC6EA?style=flat-square) | `#4FC6EA` | Cielo: cajones reservados |
| ![](https://img.shields.io/badge/-%20%20%20%20-0B1230?style=flat-square) | `#0B1230` | Fondo del modo oscuro |
| ![](https://img.shields.io/badge/-%20%20%20%20-1B2B4B?style=flat-square) | `#1B2B4B` | Texto y asfalto del modo claro |

**Tipografías:** [Nunito](https://fonts.google.com/specimen/Nunito) para títulos y el nombre *smart**Park***, e [Inter](https://fonts.google.com/specimen/Inter) para el texto.

Todos los valores están en [`src/constants/theme.ts`](src/constants/theme.ts), y los componentes base en [`src/components/ui/`](src/components/ui).

---

## 🛠️ Tecnologías

<div align="center">

| Capa | Herramienta |
|---|---|
| Framework | [Expo SDK 58](https://docs.expo.dev/) + [React Native 0.88](https://reactnative.dev/) |
| Lenguaje | TypeScript |
| Navegación | [Expo Router](https://docs.expo.dev/router/introduction/) con pestañas nativas |
| Autenticación | [Firebase Auth](https://firebase.google.com/docs/auth) |
| Almacenamiento local | `expo-sqlite/kv-store` (Android) · `localStorage` (web) |
| Diseño | Tipografías Nunito + Inter, `react-native-svg` |
| Animaciones | React Native Animated + Reanimated |
| Builds | [EAS Build](https://docs.expo.dev/build/introduction/) |

</div>

---

## 🔄 Cómo funciona

```mermaid
flowchart LR
    A([📱 Abrir app]) --> B{¿Sesión iniciada?}
    B -- No --> C[🔐 Login / Registro]
    C -->|Firebase Auth| B
    B -- Sí --> D[🅿️ Lugares por sector]
    S[🔌 ESP32 + piezos] -->|JSON cada 1 s| D
    K[🎥 Cámara IA] -.->|mismo JSON| D
    D -->|Tocar cajón| E[📋 Detalle del cajón]
    D --> H[(💾 Guardado local)]
    H --> I[📊 Panel del establecimiento]
    D --> J[👤 Cuenta]
    J -->|Cerrar sesión| C
```

---

## 🚀 Empezar

### Requisitos

- [Node.js](https://nodejs.org/) 20 o más reciente
- Un teléfono **Android** o un emulador de Android Studio
- Un proyecto en [Firebase](https://console.firebase.google.com/) con **Authentication → Correo/contraseña** activado

### 1. Clonar e instalar

```bash
git clone https://github.com/Ciitreck/SmartPark.git
cd SmartPark
npm install
```

### 2. Configurar Firebase

Copia el archivo de ejemplo y llena los valores desde
**Consola de Firebase → Configuración del proyecto → Tus apps → App web**:

```bash
cp .env.example .env.local
```

```env
EXPO_PUBLIC_FIREBASE_API_KEY=tu_api_key
EXPO_PUBLIC_FIREBASE_APP_ID=tu_app_id
# ...el resto ya viene lleno
```

> ⚠️ `.env.local` está en `.gitignore`. Nunca lo subas al repositorio.

### 3. Correr la app

```bash
npx expo start
```

Luego presiona **`a`** para abrirla en Android, o **`w`** para verla en el navegador.

---

## 📦 Generar el APK

El proyecto ya tiene perfiles de [EAS Build](https://docs.expo.dev/build/introduction/) en `eas.json`:

| Perfil | Para qué sirve | Resultado |
|---|---|---|
| `development` | Desarrollo con recarga en vivo | Build de desarrollo |
| `preview` | Instalar y probar en cualquier Android | **`.apk`** |
| `production` | Publicar en Google Play | `.aab` |

```bash
npx eas-cli@latest build --platform android --profile preview
```

Al terminar, EAS te da un enlace y un código QR para descargar el APK directo en el teléfono.

> Las variables de Firebase del build se toman del entorno `preview` de EAS, no de `.env.local`.

---

## 📁 Estructura del proyecto

```text
SmartPark/
├── assets/images/          # Ícono, splash y favicon de la app
├── hardware/               # Sketch del ESP32 con piezos y formato JSON
├── docs/
│   ├── brand/              # Logo para el README
│   └── screenshots/        # Capturas de la app
├── src/
│   ├── app/                # Pantallas (Expo Router)
│   │   ├── (tabs)/
│   │   │   ├── index.tsx   # 🅿️ Lugares por sector
│   │   │   ├── panel.tsx   # 📊 Panel del establecimiento
│   │   │   ├── sensors.tsx # 🔌 Conexión con ESP32 / cámara
│   │   │   └── account.tsx # 👤 Mi cuenta
│   │   ├── login.tsx       # 🔐 Iniciar sesión
│   │   ├── register.tsx    # ✍️ Crear cuenta
│   │   └── _layout.tsx     # Fuentes y rutas protegidas
│   ├── components/         # Mapa, cajón, hoja de detalle, formularios…
│   │   └── ui/             # Design system: botón, tarjeta, indicador en vivo, mascota…
│   ├── constants/          # Plano (sectores, cajones → piezos) y tema
│   ├── context/            # Sesión y estado del estacionamiento
│   ├── hooks/              # Tema, teclado, reloj y animaciones
│   └── lib/                # Firebase, auth, lectura de sensores y guardado local
├── app.json                # Configuración de Expo
└── eas.json                # Perfiles de build
```

---

## 📜 Scripts

| Comando | Qué hace |
|---|---|
| `npm start` | Inicia el servidor de desarrollo |
| `npm run android` | Compila y abre la app en Android |
| `npm run web` | Abre la app en el navegador |
| `npm run lint` | Revisa el código con ESLint |

---

## 🗺️ Hoja de ruta

- [x] Registro e inicio de sesión con Firebase
- [x] Rutas protegidas
- [x] Mapa de cajones con animaciones
- [x] Guardar el estado en el teléfono
- [x] Sectores y niveles
- [x] Panel del establecimiento
- [x] Design system propio
- [ ] Sincronizar los cajones en la nube para todos los usuarios
- [x] Integración con sensores de peso (ESP32 + piezos)
- [ ] Cámara con IA para detectar lugares ocupados
- [ ] Reservar un lugar
- [ ] Publicar en Google Play

---

<div align="center">

<img src="docs/brand/logo.png" alt="" width="40" />

Hecho con 💙 por **[Ciitreck](https://github.com/Ciitreck)**

<sub>smart<b>Park</b> · Encuentra lugar sin dar vueltas</sub>

</div>
