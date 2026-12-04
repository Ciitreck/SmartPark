/*
 * SmartPark · ESP32 con 6 piezos (uno por cajón)
 * ------------------------------------------------
 * Lee los piezos, decide qué cajón está ocupado y lo sirve por Wi-Fi como JSON
 * en  http://<IP-del-ESP32>/api/cajones  (la app lo pide cada segundo).
 *
 * Qué tienes que cambiar (todo está en la sección CONFIGURACIÓN):
 *   1. WIFI_SSID / WIFI_PASS
 *   2. PINES: el GPIO de cada piezo
 *   3. UMBRAL: a partir de qué lectura se considera que hay un auto
 *   4. CONECTADO: pon false en los piezos que aún no hayas cableado
 *      (la app los mostrará como "Sin señal" en vez de inventar datos)
 *
 * Probar SIN piezos: abre el Monitor Serie (115200) y escribe 1–6 + Enter
 * para ocupar/liberar ese cajón a mano. También: http://<IP>/api/probar?cajon=3
 *
 * Placa: "ESP32 Dev Module" (core de Arduino para ESP32 2.x o 3.x). No usa librerías externas.
 */

#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>

// ============================ CONFIGURACIÓN ============================

const char* WIFI_SSID = "TU_RED_WIFI";
const char* WIFI_PASS = "TU_CONTRASENA";
const char* NOMBRE    = "smartpark";        // también responde en http://smartpark.local

const int NUM = 6;

// Usa SOLO pines ADC1 (32–39): los ADC2 dejan de funcionar cuando el Wi-Fi está activo.
const int PINES[NUM] = {36, 39, 34, 35, 32, 33};

// Debe coincidir con los ids de src/constants/parking-layout.ts (sensor 0 = primer elemento).
const char* CAJONES[NUM] = {"A-01", "A-02", "A-03", "A-04", "A-05", "A-06"};

// false = ese piezo aún no está conectado → la app lo muestra "Sin señal".
bool CONECTADO[NUM] = {true, true, true, true, true, true};

// Cómo se decide "ocupado":
//  MODO_PULSO: un piezo da un PICO al recibir o perder peso y luego vuelve a ~0.
//              Cada pico fuerte alterna libre ↔ ocupado. Es lo normal con piezos.
//  MODO_NIVEL: la lectura se queda alta mientras hay peso (FSR, celda de carga con
//              HX711 convertida a 0–4095, o piezo con circuito retenedor).
#define MODO_PULSO 0
#define MODO_NIVEL 1
const int MODO = MODO_PULSO;

// Lectura del ADC (0–4095) a partir de la cual se toma en cuenta. Ajústalo viendo
// las barras "Lecturas en vivo" de la app o el Monitor Serie.
int UMBRAL[NUM] = {600, 600, 600, 600, 600, 600};

// Punto de reposo del piezo. 0 si el piezo va directo a GND (solo ve el pico al llegar
// el auto). ~2048 si lo polarizas a la mitad con un divisor (ve también el pico al irse).
int CENTRO[NUM] = {0, 0, 0, 0, 0, 0};

const unsigned long BLOQUEO_MS   = 1500;  // PULSO: ignora rebotes tras un cambio
const unsigned long CONFIRMAR_MS = 400;   // NIVEL: tiempo sostenido para confirmar
const float HISTERESIS           = 0.6;   // NIVEL: se libera bajo UMBRAL * 0.6

// ======================================================================

WebServer server(80);

bool ocupado[NUM];
int lectura[NUM];               // lo que ve la app (pico con caída suave)
unsigned long ultimoCambio[NUM];
unsigned long desde[NUM];       // NIVEL: desde cuándo la lectura cruzó el umbral

void cambiar(int i, bool valor) {
  if (ocupado[i] == valor) return;
  ocupado[i] = valor;
  ultimoCambio[i] = millis();
  Serial.printf("[%s] %s\n", CAJONES[i], valor ? "OCUPADO" : "libre");
}

void leerSensores() {
  unsigned long ahora = millis();
  for (int i = 0; i < NUM; i++) {
    if (!CONECTADO[i]) continue;
    int v = abs(analogRead(PINES[i]) - CENTRO[i]);

    // Pico retenido con caída, para que la barra de la app se vea estable
    lectura[i] = max(v, (int)(lectura[i] * 0.97));

    if (MODO == MODO_PULSO) {
      if (v >= UMBRAL[i] && ahora - ultimoCambio[i] > BLOQUEO_MS) cambiar(i, !ocupado[i]);
    } else {
      bool arriba = ocupado[i] ? v >= UMBRAL[i] * HISTERESIS : v >= UMBRAL[i];
      if (arriba != ocupado[i]) {
        if (desde[i] == 0) desde[i] = ahora;
        if (ahora - desde[i] >= CONFIRMAR_MS) { cambiar(i, arriba); desde[i] = 0; }
      } else {
        desde[i] = 0;
      }
    }
  }
}

void conCors() {
  server.sendHeader("Access-Control-Allow-Origin", "*");   // para la versión web de la app
  server.sendHeader("Cache-Control", "no-store");
}

void enviarCajones() {
  String json = "{\"dispositivo\":\"esp32-";
  json += NOMBRE;
  json += "\",\"fuente\":\"piezo\",\"cajones\":[";
  for (int i = 0; i < NUM; i++) {
    if (i) json += ",";
    json += "{\"id\":\"";
    json += CAJONES[i];
    json += "\",\"ocupado\":";
    json += ocupado[i] ? "true" : "false";
    json += ",\"lectura\":";
    json += lectura[i];
    json += ",\"ok\":";
    json += CONECTADO[i] ? "true" : "false";
    json += "}";
  }
  json += "]}";
  conCors();
  server.send(200, "application/json", json);
}

void probar() {
  int n = server.arg("cajon").toInt();          // 1–6
  if (n < 1 || n > NUM) {
    conCors();
    server.send(400, "text/plain", "Usa /api/probar?cajon=1..6");
    return;
  }
  cambiar(n - 1, !ocupado[n - 1]);
  enviarCajones();
}

void inicio() {
  String html = "<h2>SmartPark ESP32</h2><p>La app lee <a href='/api/cajones'>/api/cajones</a></p><ul>";
  for (int i = 0; i < NUM; i++) {
    html += "<li>" + String(CAJONES[i]) + ": " + (CONECTADO[i] ? (ocupado[i] ? "OCUPADO" : "libre") : "sin sensor");
    html += " (lectura " + String(lectura[i]) + ") <a href='/api/probar?cajon=" + String(i + 1) + "'>alternar</a></li>";
  }
  html += "</ul>";
  conCors();
  server.send(200, "text/html; charset=utf-8", html);
}

void comandosSerie() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c >= '1' && c < '1' + NUM) cambiar(c - '1', !ocupado[c - '1']);
  }
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);                       // 0–4095
  for (int i = 0; i < NUM; i++) {
    analogSetPinAttenuation(PINES[i], ADC_11db);  // rango completo ~0–3.3 V
    ocupado[i] = false;
    lectura[i] = 0;
    ultimoCambio[i] = 0;
    desde[i] = 0;
  }

  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);                           // respuestas más rápidas
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Conectando a Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("Listo. Escribe esta IP en la app (pestaña Sensores): ");
  Serial.println(WiFi.localIP());

  if (MDNS.begin(NOMBRE)) MDNS.addService("http", "tcp", 80);

  server.on("/", inicio);
  server.on("/api/cajones", enviarCajones);
  server.on("/api/probar", probar);
  server.onNotFound([]() { conCors(); server.send(404, "text/plain", "No existe"); });
  server.begin();
}

void loop() {
  static unsigned long ultimaLectura = 0;
  if (millis() - ultimaLectura >= 2) {            // ~500 lecturas/s por piezo
    ultimaLectura = millis();
    leerSensores();
  }
  comandosSerie();
  server.handleClient();
}
