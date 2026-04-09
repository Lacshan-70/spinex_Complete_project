/**
 * SPINEX — ESP32 firmware for FSR pressure sampling and cloud ingest.
 *
 * Hardware: ESP32 DevKit, FSR-402 (or similar) on ADC pins, 3.7V LiPo via charger module.
 * Wiring: FSR voltage divider — 3.3V — FSR — node to ADC — 10k to GND.
 *
 * Configure secrets in spinex_config.h (copy from spinex_config.example.h).
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include "spinex_config.h"

static const int NUM_SENSORS = 8;
// Default ADC1 pins on many ESP32 boards (adjust for your layout)
static const int SENSOR_PINS[NUM_SENSORS] = {36, 39, 34, 35, 32, 33, 25, 26};

static const uint32_t SAMPLE_INTERVAL_MS = 200;
static const uint32_t UPLOAD_INTERVAL_MS = 1000;

unsigned long lastSampleMs = 0;
unsigned long lastUploadMs = 0;

// Running sums for averaging before upload
float zoneAccum[NUM_SENSORS] = {0};
uint16_t zoneSamples = 0;

float readNormalized(int pin) {
  int raw = analogRead(pin);
  // ESP32 ADC ~ 0–4095; map to 0.0–1.0 (calibrate per build)
  float n = raw / 4095.0f;
  if (n < 0.0f) n = 0.0f;
  if (n > 1.0f) n = 1.0f;
  return n;
}

void sampleSensors() {
  for (int i = 0; i < NUM_SENSORS; i++) {
    zoneAccum[i] += readNormalized(SENSOR_PINS[i]);
  }
  zoneSamples++;
}

void uploadAveraged() {
  if (zoneSamples == 0) return;

  StaticJsonDocument<512> zdoc;
  JsonObject zones = zdoc.to<JsonObject>();
  const char* keys[NUM_SENSORS] = {
    "cervical", "thoracic_upper", "thoracic_mid", "thoracic_lower",
    "lumbar_upper", "lumbar_mid", "lumbar_lower", "sacral"
  };

  float sum = 0.0f;
  float maxp = 0.0f;
  for (int i = 0; i < NUM_SENSORS; i++) {
    float v = zoneAccum[i] / (float)zoneSamples;
    zones[keys[i]] = v;
    sum += v;
    if (v > maxp) maxp = v;
  }
  float avg = sum / (float)NUM_SENSORS;

  memset(zoneAccum, 0, sizeof(zoneAccum));
  zoneSamples = 0;

  int batteryMv = 3700;

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[SPINEX] WiFi down — skip upload");
    return;
  }

  HTTPClient http;
  String url = String(API_USE_HTTPS ? "https://" : "http://") + String(API_HOST) + String(API_INGEST_PATH);
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-API-Key", DEVICE_API_KEY);

  StaticJsonDocument<768> doc;
  doc["device_serial"] = DEVICE_SERIAL;
  doc["battery_mv"] = batteryMv;
  doc["firmware"] = FIRMWARE_VERSION;
  doc["avg_pressure"] = avg;
  doc["max_pressure"] = maxp;
  JsonObject z = doc.createNestedObject("zones");
  for (int i = 0; i < NUM_SENSORS; i++) {
    z[keys[i]] = zones[keys[i]];
  }

  String body;
  serializeJson(doc, body);
  int code = http.POST(body);
  http.end();

  Serial.print("[SPINEX] Upload HTTP ");
  Serial.println(code);
}

void setupWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(SPINEX_WIFI_SSID, SPINEX_WIFI_PASS);
  Serial.print("[SPINEX] Connecting WiFi");
  uint8_t retries = 0;
  while (WiFi.status() != WL_CONNECTED && retries < 40) {
    delay(500);
    Serial.print(".");
    retries++;
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[SPINEX] IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("[SPINEX] WiFi connect failed — check credentials.");
  }
}

void setup() {
  Serial.begin(115200);
  analogSetAttenuation(ADC_11db);
  for (int i = 0; i < NUM_SENSORS; i++) {
    pinMode(SENSOR_PINS[i], INPUT);
  }
  setupWiFi();
}

void loop() {
  unsigned long now = millis();

  if (now - lastSampleMs >= SAMPLE_INTERVAL_MS) {
    lastSampleMs = now;
    sampleSensors();
  }

  if (now - lastUploadMs >= UPLOAD_INTERVAL_MS) {
    lastUploadMs = now;
    uploadAveraged();
  }
}
